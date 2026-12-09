// Score stability survey: the spread of every value over a stab.sh run (its conditions' scores.js / live.js JSONs, found by
// the stamp each log starts with). Both sides of each run are the same build (--branch-ref = --base), so every side is a
// run of the same take. Per value: all runs' min–max (spread), the spread within each offset, the CPU-loaded runs against
// the rest, and the values. Timing values in ms (Rhythm's beat ms, PD's timing) are also given offset-corrected (the take
// starts offset ms later, so its true lateness grows by the offset). Thresholds (the user's): 3 points, 5 cents, 5 Hz,
// 10 ms. Usage: node scripts/stability/spread.js <stab log dir> [more dirs…] [--json out] [--all]
const fs = require('fs'), path = require('path');
const LOGS = path.join(__dirname, '..', 'design-verify', 'logs');
const args = process.argv.slice(2), dirs = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--json'));
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null, ALL = args.includes('--all');
const flat = (o, pre = '', out = {}, d = 0) => { if (d > 4 || !o || typeof o !== 'object') return out;
  for (const [k, v] of Object.entries(o)) { const key = pre ? `${pre} ${k}` : k; if (typeof v === 'number') out[key] = v; else flat(v, key, out, d + 1); } return out; };
const vals = {}; // key -> [{v, cond, off}]
const put = (key, v, cond) => { const off = cond === 'cpu' ? 0 : +cond; (vals[key] ||= []).push({ v, cond, off }); };
for (const dir of dirs) for (const f of fs.readdirSync(dir)) {
  const m = f.match(/^(scores|live)-(\w+)\.log$/); if (!m) continue;
  const head = fs.readFileSync(path.join(dir, f), 'utf8').match(/^(?:scores|live) (\S+)/m); if (!head) continue;
  const jf = path.join(LOGS, `${m[1]}-${head[1]}.json`); if (!fs.existsSync(jf)) continue;
  const r = JSON.parse(fs.readFileSync(jf, 'utf8')), cond = m[2];
  if (m[1] === 'scores') { for (const [stim, sides] of Object.entries(r.stims || {})) for (const side of ['master', 'branch']) for (const run of sides[side] || [])
      for (const [tool, o] of Object.entries(run || {})) if (o && typeof o === 'object' && tool !== '__errors') for (const [k, v] of Object.entries({ ...flat(o.raw), ...(o.nums || {}) })) put(`${stim} · ${tool} · ${k}`, v, cond); }
  else for (const [key, sides] of Object.entries(r)) { if (!sides || !sides.master) continue; const [stim, tool] = key.split(' ');
    for (const side of ['master', 'branch']) for (const run of sides[side] || []) for (const s of run.samples || []) for (const [k, v] of Object.entries(s)) if (k !== 'at' && typeof v === 'number') put(`${stim} · ${tool} · ${k} @${s.at}`, v, cond); }
}
const unit = k => / ct\b|cents/.test(k) ? ['ct', 5] : /Hz\b/.test(k) ? ['Hz', 5] : / ms\b|offsetMs|timing ms/.test(k) ? ['ms', 10] : ['pt', 3];
const sp = xs => xs.length ? +(Math.max(...xs) - Math.min(...xs)).toFixed(2) : 0;
const rows = [];
for (const [k, list] of Object.entries(vals)) {
  if (list.length < 3) continue;
  const [u, thr] = unit(k), all = list.map(x => x.v), timing = u === 'ms';
  const corr = timing ? list.map(x => x.v - x.off) : all;
  const byOff = {}; for (const x of list.filter(x => x.cond !== 'cpu')) (byOff[x.off] ||= []).push(timing ? x.v - x.off : x.v);
  const cpu = list.filter(x => x.cond === 'cpu').map(x => timing ? x.v : x.v), rest = list.filter(x => x.cond !== 'cpu').map(x => timing ? x.v - x.off : x.v);
  const withinOff = Math.max(0, ...Object.values(byOff).map(sp));
  rows.push({ k, unit: u, thr, n: list.length, spread: sp(all), spreadCorrected: timing ? sp(corr) : undefined, withinOffset: withinOff,
    cpuOutside: cpu.filter(v => v < Math.min(...rest) || v > Math.max(...rest)).length, over: (timing ? sp(corr) : sp(all)) > thr,
    byOffset: Object.fromEntries(Object.entries(byOff).map(([o, xs]) => [o, xs])), cpu });
}
rows.sort((a, b) => (b.over - a.over) || ((b.spreadCorrected ?? b.spread) / b.thr - (a.spreadCorrected ?? a.spread) / a.thr));
for (const r of rows.filter(r => ALL || r.over)) console.log(`${r.over ? '✗' : ' '} ${String(r.spreadCorrected ?? r.spread).padStart(6)} ${r.unit.padEnd(2)} (thr ${r.thr}) n ${String(r.n).padStart(2)} within-offset ${r.withinOffset} cpu-outside ${r.cpuOutside}  ${r.k}  ${Object.entries(r.byOffset).map(([o, xs]) => `${o}ms:${xs.join('/')}`).join(' ')} cpu:${r.cpu.join('/')}`);
console.log(`\n${rows.length} values, ${rows.filter(r => r.over).length} over the threshold`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rows, null, 1));
