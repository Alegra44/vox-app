// Release O, Runs (Scale Run): the synthetic checks from RELEASE_O.md. Silent (headless), under the run lock, a throwaway
// account on the LOCAL stack (deleted at exit).
//   1. a correct run (a stand-in voice, legato, started 300 ms after the window opens) scores ≥ 90, every pattern, every speed
//   2. one note a semitone off: that note's pitch drops ≥ 30; every other note's pitch within 3 of the correct run's, its
//      onset found, its score within 6 (the timing's frame-to-frame jitter)
//   3. uneven timing (notes alternately a quarter of a note early and late: 62, 42, 31 ms): timing average down ≥ 8, pitch within 3
//   4. silence: nothing heard, 0
//   5. the reference's bleed, nobody there, on the loop rig (bleed.js's, D 120 ms) at gains 0.125 and 0.58: 0
// A speed where 1–3 fail is reported: the speed row would stop at the fastest speed that passes.
// Usage: VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" node scripts/release-o/runs.js
//   [--speeds 4,6,8] [--patterns fall,turn,…] [--level intermediate] [--only correct,semitone,uneven,silence,bleed] [--out f.json]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local') { console.error('runs.js runs against the local Supabase stack only'); process.exit(2); }
const fs = require('fs');
const C = require('../design-verify/common');
const { SINGER, LOOP } = require('./rig');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SPEEDS = (arg('--speeds') || '4,6,8').split(',').map(Number);
const PATTERNS = (arg('--patterns') || 'fall,turn,blues,octave,grace,bluesturn').split(',');
const LEVEL = arg('--level') || 'intermediate', ONLY = arg('--only') ? arg('--only').split(',') : null;
const want = k => !ONLY || ONLY.includes(k);
let pass = 0, fail = 0; const out = { level: LEVEL, takes: [], speedFails: {} };
const check = (name, ok, d, speed) => { console.log(`  ${ok ? '✓' : '✗'} ${name}${d ? ` — ${d}` : ''}`); ok ? pass++ : fail++; if (!ok && speed) out.speedFails[speed] = (out.speedFails[speed] || 0) + 1; };

// one take in the page: pattern, speed; sing: null (silence) or {late, off: index a semitone sharp, jitter ms}
async function take(page, pat, speed, sing) {
  return C.G.step(`run ${pat} ${speed}`, 60, () => page.evaluate(async ([pat, speed, sing, level]) => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    if (exerciseLevel !== level) setExerciseLevel(level);
    setScaleMode('runs'); document.getElementById('runPatternSel').value = pat; newRunRoot(); setRunSpeed(speed);
    window.__lastRun = undefined;
    const btn = document.getElementById('scaleStartBtn');
    btn.click();
    let u = performance.now() + 15000;
    while (!(runsActive && btn.textContent === t('runs_sing_btn')) && performance.now() < u) await sleep(3);
    const slots = runSlots(runRootMidi, runPattern(), runSpeed);
    let acts = null;
    if (sing && window.__sing) {
      const t0 = audioCtx.currentTime + sing.late / 1000;
      const notes = slots.map((s, i) => ({ midi: s.midi + (i === sing.off ? sing.dir : 0), on: t0 + (s.startMs + (i > 0 && sing.jitter ? (i % 2 ? sing.jitter : -sing.jitter) : 0)) / 1000 }));
      notes.forEach((n, i) => { n.off = i + 1 < notes.length ? notes[i + 1].on : t0 + (s => (s.startMs + s.lenMs) / 1000)(slots[slots.length - 1]); });
      acts = __sing.legato(notes).map(x => Math.round((x - t0) * 1000));
    }
    u = performance.now() + 20000;
    while ((runsActive || window.__lastRun === undefined) && performance.now() < u) await sleep(20);
    if (window.__sing) __sing.stop();
    const r = window.__lastRun;
    return { slots: slots.map(s => ({ midi: s.midi, startMs: Math.round(s.startMs), lenMs: Math.round(s.lenMs) })), acts, result: r ? r.take : 'no result', frames: r && r.frames };
  }, [pat, speed, sing, LEVEL]));
}
const fmt = r => r && r.notes ? `${r.score} (pitch ${r.pitch}, timing ${r.timing}) · ${r.notes.map(n => `${n.pitch}/${n.offsetMs === null ? '—' : n.offsetMs}`).join(' ')}` : JSON.stringify(r);

async function setup(page, sd) {
  await C.clearOverlays(page);
  await page.evaluate(async sd => { const k = await sdOutputKey(); if (sd) sdSave(k, { ms: sd, how: 'measured', heard: 10, gain: null, rig: true, at: Date.now() }); }, sd);
  await C.showPanel(page, 'exercises'); await C.clearOverlays(page);
  await page.evaluate(() => document.querySelector('[data-extype="scale"]').click());
  await C.sleep(300);
}

(async () => {
  const b = await C.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream'] });
  try {
    const a = await C.openPage(b, {}); await C.signUp(a.page, 'dvruns', 'Runs O'); const state = await a.ctx.storageState(); await a.ctx.close();
    // the singer's device: output 40 ms, input 25 ms, no bleed (the bleed has its own check, on the loop rig)
    const { ctx, page } = await C.openPage(b, { storageState: state, prepare: c => c.addInitScript(SINGER, [40, 25, 0]) });
    try {
      await setup(page, 65); if (process.env.RUNS_DEBUG) await page.evaluate(() => { window.__runsDebug = true; });
      for (const speed of SPEEDS) {
        console.log(`\n== ${speed} notes a second, level ${LEVEL}`);
        for (const pat of PATTERNS) {
          const base = await take(page, pat, speed, { late: 300 });
          out.takes.push({ case: 'correct', pat, speed, ...base });
          const r = base.result;
          if (process.env.RUNS_DEBUG) console.log(JSON.stringify({ slots: base.slots, acts: base.acts, frames: base.frames }));
          if (want('correct')) check(`${pat} ${speed}/s correct ≥ 90`, r && r.score >= 90, fmt(r), speed);
          if (want('semitone') && r && r.notes) {
            // note 3 (or the last) a semitone off: sharp, or flat where sharp is a neighbour's pitch (that would be its onset)
            const k = Math.min(2, r.notes.length - 1), nb = [base.slots[k - 1], base.slots[k + 1]].filter(Boolean).map(x => x.midi);
            const dir = nb.includes(base.slots[k].midi + 1) ? -1 : 1, s = await take(page, pat, speed, { late: 300, off: k, dir });
            out.takes.push({ case: 'semitone', pat, speed, off: k, dir, ...s });
            const q = s.result, others = q && q.notes ? q.notes.every((n, i) => i === k || (Math.abs(n.pitch - r.notes[i].pitch) <= 3 && n.offsetMs !== null && Math.abs(n.score - r.notes[i].score) <= 6)) : false;
            check(`${pat} ${speed}/s note ${k + 1} a semitone ${dir > 0 ? 'sharp' : 'flat'}: it drops, the others' pitch within 3 (score within 6)`, q && q.notes && q.notes[k].pitch <= r.notes[k].pitch - 30 && others, fmt(q), speed);
          }
          if (want('uneven') && r && r.notes) {
            const jit = Math.round(250 / speed), s = await take(page, pat, speed, { late: 300, jitter: jit }); // a quarter of a note: 62, 42, 31 ms
            out.takes.push({ case: 'uneven', pat, speed, ...s });
            const q = s.result;
            check(`${pat} ${speed}/s uneven (±${jit} ms): timing down ≥ 8, pitch within 3`, q && q.notes && r.timing - q.timing >= 8 && Math.abs(q.pitch - r.pitch) <= 3, fmt(q), speed);
          }
        }
      }
      if (want('silence')) {
        const s = await take(page, 'fall', 4, null); out.takes.push({ case: 'silence', ...s });
        check('silence: nothing heard, 0', s.result === null, JSON.stringify(s.result));
      }
    } finally { await ctx.close(); }
    if (want('bleed')) for (const gain of [0.125, 0.58]) {
      const { ctx, page } = await C.openPage(b, { storageState: state, prepare: c => c.addInitScript(LOOP, { D: 120, gain }) });
      try {
        await setup(page, 120); if (process.env.RUNS_DEBUG) await page.evaluate(() => { window.__runsDebug = true; });
        console.log(`\n== loop rig, gain ${gain}, nobody there`);
        for (const pat of ['fall', 'octave']) for (const speed of [4, 8]) {
          const s = await take(page, pat, speed, null); out.takes.push({ case: 'bleed', gain, pat, speed, ...s });
          if (process.env.RUNS_DEBUG) console.log(JSON.stringify({ anchor: s.result && s.frames && s.frames.filter(f => f[1]).slice(0, 12) }));
          check(`bleed ${gain} ${pat} ${speed}/s: 0`, s.result === null || (s.result && s.result.score === 0), fmt(s.result));
        }
      } finally { await ctx.close(); }
    }
  } finally { await b.close(); C.cleanup(); }
  const fs2 = Object.keys(out.speedFails);
  console.log(`\n${pass} passed, ${fail} failed${fs2.length ? ` · speeds with failures: ${fs2.join(', ')}` : ''}`);
  if (arg('--out')) fs.writeFileSync(arg('--out'), JSON.stringify(out, null, 1));
  process.exit(fail ? 1 : 0);
})();
