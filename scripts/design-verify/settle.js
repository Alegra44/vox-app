// Settles scores4b and live on production (user, 2026-12-02; automated in prod.sh 2026-12-03): reads every new and previous
// deployment's run's scores4b.log and live.log (prod.sh's directories, named on the command line as N:<dir> (the new
// deployment; L: also accepted) or P:<dir> (the previous one; K: also accepted)) and applies the rule: a value is REAL only if it moves
// the same way in every L run (flagged ✗ by the check itself, L's median vs the base build's median for the direction, the same sign each
// time) and L's median sits outside every K run (outside the range of K's own three values in each K run). Everything
// else is noise. Also prints, per value, K's production spread over all its runs (the A/A tolerance proposal).
// Usage: node scripts/design-verify/settle.js N:<prod dir> … P:<prod dir> …  [--json out.json]
// Exit 3 when a value is REAL (stop and report), 0 when NOISE, 2 when runs were cut short and leave a value open.
// (Inside, side L = new, K = previous: the names from release L's settle.)
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const runs = args.filter(a => /^[LKNP]:/.test(a)).map(a => ({ side: { N: 'L', P: 'K' }[a[0]] || a[0], tag: a[0], dir: a.slice(2) }));
const num = v => (v === '' || v == null || isNaN(Number(v))) ? v : Number(v);
const med = xs => { const n = xs.filter(x => typeof x === 'number').sort((a, b) => a - b); return n.length ? n[Math.floor(n.length / 2)] : null; };

// one log → { key: { base:[…], site:[…], gate } }
function parse(file, check) {
  const out = {}; if (!fs.existsSync(file)) return out;
  let sec = '', tool = '';
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    let m;
    if ((m = line.match(/^== (.+?): median of/))) { sec = m[1]; tool = ''; continue; }
    if ((m = line.match(/^-- (.+)$/))) { tool = m[1].trim(); continue; }
    if ((m = line.match(/^\s+([✓✗]) (.+?)\s{2,}(\S+) → (\S+)\s+\(master ([^;]+); branch ([^)]+)\)/))) {
      const label = m[2].trim();
      out[`${check} | ${sec}${tool ? ' · ' + tool : ''} | ${label}`] = { flagged: m[1] === '✗', base: m[5].split('/').map(num), site: m[6].split('/').map(num) };
    }
  }
  return out;
}
const GATE = 2; // (printed only) the checks' gates: scores.js ±2 or master's own range / ±1% where wider; live.js ±2. "Moved" = the check's own ✗.
const data = {}; // key → [{side, run, base, site}]
runs.forEach((r, i) => {
  for (const check of ['scores4b', 'live']) {
    const vals = parse(path.join(r.dir, `${check}.log`), check);
    for (const [k, v] of Object.entries(vals)) (data[k] = data[k] || []).push({ side: r.side, run: `${r.tag}${runs.slice(0, i + 1).filter(x => x.side === r.side).length}`, ...v });
  }
});
const nL = runs.filter(r => r.side === 'L').length, nK = runs.filter(r => r.side === 'K').length;
if (!nL || !nK) { console.error('settle.js: needs at least one N: and one P: run'); process.exit(2); }
if (!Object.keys(data).length) { console.error('settle.js: no values in any run\'s logs (the runs failed before measuring): no verdict'); process.exit(2); }
// A run cut short (its log missing, without the check's GATE line, or ended by an error) can't count towards NOISE by its absence: with one,
// NOISE is given only if it is already certain, i.e. every value has two finished new runs that don't move it the same way.
// Which checks the A/B repeats is in prod.sh's own line ("AB start: scores4b live failed; …"); without it, every check with a log.
const abLine = runs.map(r => { try { return fs.readFileSync(path.join(r.dir, 'progress.txt'), 'utf8').match(/AB start: (.+?) failed/); } catch { return null; } }).find(Boolean);
const CHECKS = ['scores4b', 'live'].filter(c => abLine ? abLine[1].split(' ').includes(c) : runs.some(r => fs.existsSync(path.join(r.dir, `${c}.log`))));
const finished = (r, c) => { const f = path.join(r.dir, `${c}.log`); if (!fs.existsSync(f)) return false; const t = fs.readFileSync(f, 'utf8'); return /^GATE:/m.test(t) && !/^\s*(name: ')?(\w+\.\w+: )?\w*Error\b/m.test(t); };
const cut = runs.flatMap(r => CHECKS.filter(c => !finished(r, c)).map(c => `${path.basename(r.dir)}/${c}`));
const real = [], moved = [], open = [], tol = {};
for (const [k, rs] of Object.entries(data)) {
  const L = rs.filter(r => r.side === 'L'), K = rs.filter(r => r.side === 'K');
  const numeric = rs.every(r => r.site.concat(r.base).every(x => typeof x === 'number'));
  // K on production over all its runs: the A/A tolerance proposal (K's values vs the base build's, all runs)
  if (numeric && K.length) {
    const kAll = K.flatMap(r => r.site), kDev = K.map(r => med(r.site) - med(r.base));
    tol[k] = { kMin: Math.min(...kAll), kMax: Math.max(...kAll), kDevMin: Math.min(...kDev), kDevMax: Math.max(...kDev) };
  }
  let signs, outsideK;
  if (numeric) {
    const d = L.map(r => med(r.site) - med(r.base));
    signs = L.map((r, i) => r.flagged ? (Math.sign(d[i]) || 1) : 0); // moved = the check's own ✗ (its gate), direction from the medians
    outsideK = L.every(r => K.every(kr => { const m = med(r.site); return m < Math.min(...kr.site) || m > Math.max(...kr.site); }));
  } else { // a label (good/warn, bands): moves when L's median label differs from the base's
    const mode = xs => { const c = {}; xs.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
    signs = L.map(r => r.flagged ? `${mode(r.base)}→${mode(r.site)}` : 0); // the direction: warn→good and good→warn are opposite moves
    outsideK = L.every(r => K.every(kr => !kr.site.includes(mode(r.site))));
  }
  const allSame = L.length === nL && signs.every(s => s !== 0 && s === signs[0]);
  const fin = signs.filter((s, i) => finished(runs.filter(r => r.side === 'L')[Number(L[i].run.slice(1)) - 1], k.split(' | ')[0]));
  if (cut.length && CHECKS.includes(k.split(' | ')[0]) && !(fin.length >= 2 && !fin.every(s => s !== 0 && s === fin[0]))) open.push(k);
  const anyMove = signs.some(s => s !== 0);
  const row = { key: k, L: L.map(r => `${r.run} ${r.base.join('/')}→${r.site.join('/')}`), K: K.map(r => `${r.run} ${r.base.join('/')}→${r.site.join('/')}`), signs, outsideK };
  if (allSame && outsideK && K.length === nK) real.push(row); else if (anyMove) moved.push(row);
}
console.log(`runs: new ${nL}, previous ${nK}; values compared: ${Object.keys(data).length}`);
console.log(`\nREAL (same direction flagged ✗ by the check in every new run and outside every previous run): ${real.length}`);
real.forEach(r => console.log(`  ${r.key}\n     L: ${r.L.join(' | ')}\n     K: ${r.K.join(' | ')}`));
console.log(`\nmoved in some new run but not real: ${moved.length}`);
moved.forEach(r => console.log(`  ${r.key}  signs [${r.signs.join(',')}] outside every K run: ${r.outsideK}\n     L: ${r.L.join(' | ')}\n     K: ${r.K.join(' | ')}`));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ runs, real, moved, tol }, null, 1));
if (cut.length) console.log(`\nruns cut short: ${cut.join(', ')}; values they leave open: ${open.length}`);
if (cut.length && open.length && !real.length) { console.log('\nVERDICT NONE: incomplete, run the missing rounds'); process.exit(2); }
console.log(`\nVERDICT ${real.length ? 'REAL: ' + real.length + ' value(s)' : 'NOISE'}`);
process.exitCode = real.length ? 3 : 0;
