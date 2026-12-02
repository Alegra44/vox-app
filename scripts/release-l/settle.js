// Settles scores4b and live (user, 2026-12-02): reads every L and K run's scores4b.log and live.log (prod.sh's
// directories, named on the command line as L:<dir> or K:<dir>) and applies the rule: a value is REAL only if it moves
// the same way in every L run (flagged ✗ by the check itself, L's median vs the base build's median for the direction, the same sign each
// time) and L's median sits outside every K run (outside the range of K's own three values in each K run). Everything
// else is noise. Also prints, per value, K's production spread over all its runs (the A/A tolerance proposal).
// Usage: node scripts/release-l/settle.js L:<prod dir> … K:<prod dir> …  [--json out.json]
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const runs = args.filter(a => /^[LK]:/.test(a)).map(a => ({ side: a[0], dir: a.slice(2) }));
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
    for (const [k, v] of Object.entries(vals)) (data[k] = data[k] || []).push({ side: r.side, run: `${r.side}${runs.slice(0, i + 1).filter(x => x.side === r.side).length}`, ...v });
  }
});
const nL = runs.filter(r => r.side === 'L').length, nK = runs.filter(r => r.side === 'K').length;
const real = [], moved = [], tol = {};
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
    signs = L.map(r => r.flagged ? 1 : 0);
    outsideK = L.every(r => K.every(kr => !kr.site.includes(mode(r.site))));
  }
  const allSame = L.length === nL && signs.every(s => s !== 0 && s === signs[0]);
  const anyMove = signs.some(s => s !== 0);
  const row = { key: k, L: L.map(r => `${r.run} ${r.base.join('/')}→${r.site.join('/')}`), K: K.map(r => `${r.run} ${r.base.join('/')}→${r.site.join('/')}`), signs, outsideK };
  if (allSame && outsideK && K.length === nK) real.push(row); else if (anyMove) moved.push(row);
}
console.log(`runs: L ${nL}, K ${nK}; values compared: ${Object.keys(data).length}`);
console.log(`\nREAL (same direction flagged ✗ by the check in every L run and outside every K run): ${real.length}`);
real.forEach(r => console.log(`  ${r.key}\n     L: ${r.L.join(' | ')}\n     K: ${r.K.join(' | ')}`));
console.log(`\nmoved in some L run but not real: ${moved.length}`);
moved.forEach(r => console.log(`  ${r.key}  signs [${r.signs.join(',')}] outside every K run: ${r.outsideK}\n     L: ${r.L.join(' | ')}\n     K: ${r.K.join(' | ')}`));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ runs, real, moved, tol }, null, 1));
console.log(`\nVERDICT ${real.length ? 'REAL: ' + real.length + ' value(s)' : 'NOISE'}`);

// --tolerances <out.json>: production tolerances from K's runs (the previous deployment on production against the same
// local base build: an A/A). The level of a value drifts between sessions on both sides together (Register Coach chest
// reads 67-68 in some sessions, 71-72 in others, base and site alike), so the tolerance is on the difference, site
// median minus base median, not on the level. Per value: K's differences over all K runs, [dmin, dmax]; a production
// run passes a value when |difference| <= T = max(2, the largest |difference| K showed) (symmetric: a value that
// can jump one way on K can jump the other way too; never tighter than the ±2 gate). Labels: passes when the site's label is the base's, or one K's site showed. Checked here: every L run, and
// every K run left out of its own tolerances (leave-one-out).
if (args.includes('--tolerances')) {
  const outFile = args[args.indexOf('--tolerances') + 1];
  const clean = xs => xs.filter(x => x !== '—' && x !== null && x !== undefined);
  const medOf = xs => { const n = clean(xs); if (!n.length) return null; if (n.every(x => typeof x === 'number')) return med(n);
    const c = {}; n.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
  const build = (except) => { const t = {}; for (const [k, rs] of Object.entries(data)) {
    const K = rs.filter(r => r.side === 'K' && r.run !== except); if (!K.length) continue;
    const pairs = K.map(r => [medOf(r.base), medOf(r.site)]).filter(([a, b]) => a !== null && b !== null);
    if (!pairs.length) continue;
    if (pairs.every(([a, b]) => typeof a === 'number' && typeof b === 'number')) {
      const d = pairs.map(([a, b]) => b - a); const T = Math.max(2, ...d.map(Math.abs)); t[k] = { dmin: Math.min(...d), dmax: Math.max(...d), lo: -T, hi: T, runs: pairs.length };
    } else t[k] = { labels: [...new Set(pairs.map(([, b]) => String(b)))], runs: pairs.length };
  } return t; };
  const judge = (t, side, run) => { const bad = []; for (const [k, rs] of Object.entries(data)) { const r = rs.find(x => x.side === side && x.run === run); if (!r || !t[k]) continue;
    const a = medOf(r.base), b = medOf(r.site); if (a === null || b === null) continue;
    const ok = t[k].labels ? String(b) === String(a) || t[k].labels.includes(String(b)) : typeof a === 'number' && typeof b === 'number' && b - a >= t[k].lo && b - a <= t[k].hi;
    if (!ok) bad.push(`${k}: ${a} → ${b} (${t[k].labels ? 'K ' + t[k].labels.join('/') : 'difference ' + (+(b - a).toFixed(2)) + ', K allows ' + (+t[k].lo.toFixed(2)) + '…' + (+t[k].hi.toFixed(2))})`); } return bad; };
  const all = build(null);
  console.log(`\nTOLERANCES from K's ${nK} production runs (site - base difference): ${Object.keys(all).length} values`);
  const runIds = [...new Set(Object.values(data).flat().map(r => r.side + '|' + r.run))];
  for (const id of runIds) { const [side, run] = id.split('|'); const t = side === 'K' ? build(run) : all; const bad = judge(t, side, run);
    console.log(`  ${run}${side === 'K' ? ' (left out)' : ''}: ${bad.length ? bad.length + ' outside: ' + bad.join('; ') : 'all within'}`); }
  fs.writeFileSync(outFile, JSON.stringify({ made: new Date().toISOString(), from: runs.filter(r => r.side === 'K').map(r => path.basename(r.dir)),
    rule: "per value: |site median - base median| <= max(2, the largest |difference| over K's runs); labels: the base's or one K's site showed", values: all }, null, 1));
}
