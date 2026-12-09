// Score stability survey (design/accuracy/SURVEY_STABILITY.md), step 0: the spread already in the logs. Every scores.js
// and live.js JSON whose base build is <ref> (default 7856d21, master from release L to M), its "master" side only (the
// base build served locally: the same code every run), per stimulus, tool and value: n, min, max, spread, the values.
// Usage: node scripts/stability/mine.js <logs dir> [--base 7856d21] [--json out]
const fs = require('fs'), path = require('path');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DIR = process.argv[2], BASE = arg('--base') === 'any' ? '' : (arg('--base') || '7856d21');
const acc = {}; let files = 0;
const flat = (o, pre = '', out = {}, depth = 0) => { if (depth > 4 || !o || typeof o !== 'object') return out;
  for (const [k, v] of Object.entries(o)) { const key = pre ? `${pre} ${k}` : k; if (typeof v === 'number') out[key] = v; else flat(v, key, out, depth + 1); } return out; };
const add = (stim, tool, nums) => { for (const [k, v] of Object.entries(nums || {})) if (typeof v === 'number') ((acc[`${stim} · ${tool} · ${k}`] ||= [])).push(v); };
for (const f of fs.readdirSync(DIR)) {
  if (!/^(scores|live)-.*\.json$/.test(f)) continue;
  let r; try { r = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { continue; }
  if (f.startsWith('scores')) {
    if (!String(r.base || '').startsWith(BASE)) continue; files++;
    for (const [stim, sides] of Object.entries(r.stims || {})) for (const run of sides.master || []) for (const [tool, o] of Object.entries(run || {})) add(stim, tool, o && { ...flat(o.raw), ...(o.nums || {}) });
  } else {
    if (r.base && !String(r.base).startsWith(BASE)) continue;
    let used = false;
    for (const [key, sides] of Object.entries(r)) { if (!sides || !sides.master) continue; used = true;
      const [stim, tool] = key.split(' ');
      for (const run of sides.master) for (const s of run.samples || []) { const nums = {}; for (const [k, v] of Object.entries(s)) if (k !== 'at') nums[`${k} @${s.at}`] = v; add(stim, tool, nums); } }
    if (used) files++;
  }
}
const rows = Object.entries(acc).map(([k, xs]) => ({ k, n: xs.length, min: Math.min(...xs), max: Math.max(...xs), spread: +(Math.max(...xs) - Math.min(...xs)).toFixed(2), xs }))
  .filter(r => r.n >= 4).sort((a, b) => b.spread - a.spread);
console.log(`${files} files, base ${BASE}`);
for (const r of rows.filter(r => r.spread > 0)) console.log(`${String(r.spread).padStart(6)}  n ${String(r.n).padStart(3)}  ${r.min}–${r.max}  ${r.k}`);
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(rows, null, 1));
