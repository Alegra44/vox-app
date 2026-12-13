// Release O, Flow (Rhythm): the checks from RELEASE_O.md. Silent (headless), under the run lock, a throwaway account on
// the LOCAL stack with the choir plan (Rhythm is a Pro tool), deleted at exit.
//   1. a stand-in voice on every target (per syllable a 15 ms noise consonant, then a voiced tone): ≥ 90 and every target
//      hit, both feels, every pattern
//   2. the same voice 40 ms early and 40 ms late: the mean offset −40 ± 15 and +40 ± 15, both feels (straight eighths)
//   3. the beat alone, nobody there, on the loop rig (bleed.js's, D 120 ms) at gains 0.125 and 0.58: 0 hits, every pattern
//      and feel
//   4. the stand-in voice with the beat in the mic (the in-context device, the output at 0.125 and 0.58): ≥ 90, every
//      target hit (the beat mustn't mask the voice), both feels, patterns eighths, burst and pocket
//   --real (Tuesday's guard session, LOUD, only on the user's go, 09:00–21:00): check 3 on this Mac's own speakers and
//      microphone instead of the loop rig (a visible window, the echo canceller on as the app asks, the system volume set to
//      each of --volumes and put back at exit, the speaker delay measured by the app's own sheet), patterns eighths and
//      pocket in both feels, 2 takes each: 0 hits. Nobody in the room may speak or sing during it.
// Usage: VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" node scripts/release-o/flow.js
//   [--only voice,shift,beat,mixed] [--feels boombap,halftime] [--patterns eighths,…] [--out f.json]
//   [--real --volumes 50,100]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local') { console.error('flow.js runs against the local Supabase stack only'); process.exit(2); }
const fs = require('fs');
const C = require('../design-verify/common'), { db } = require('../choir-verify/testAccounts');
const { SINGER, LOOP } = require('./rig');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const FEELS = (arg('--feels') || 'boombap,halftime').split(',');
const PATTERNS = (arg('--patterns') || 'eighths,burst,triplets,pocket,and').split(',');
const ONLY = arg('--only') ? arg('--only').split(',') : null, want = k => !ONLY || ONLY.includes(k);
const Do = 40, Di = 25, REAL = process.argv.includes('--real'), VOLUMES = (arg('--volumes') || '50,100').split(',').map(Number);
const { execFileSync } = require('child_process'), osa = cmd => execFileSync('osascript', ['-e', cmd]).toString().trim();
let pass = 0, fail = 0; const out = { takes: [] };
const check = (name, ok, d) => { console.log(`  ${ok ? '✓' : '✗'} ${name}${d ? ` — ${d}` : ''}`); ok ? pass++ : fail++; };

// one take: pattern, feel; shift: null (nobody) or ms early (−) / late (+) against the targets
async function take(page, pat, feel, shift) {
  return C.G.step(`flow ${pat} ${feel}`, 60, () => page.evaluate(async ([pat, feel, shift, Do]) => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    setRhythmMode('flow'); document.getElementById('flowPatternSel').value = pat; setFlowFeel(feel);
    window.__lastFlow = undefined;
    document.getElementById('rhythmStartBtn').click();
    let u = performance.now() + 15000;
    while (!(flowActive && flowTargets.length) && performance.now() < u) await sleep(3);
    if (shift !== null && window.__sing) {
      const sp = flowWin * 2, dur = Math.min(0.18, sp * 0.7);
      __sing.syllables(flowTargets.map(ts => ({ on: ts + Do / 1000 + shift / 1000, dur, midi: 50 })));
    }
    u = performance.now() + 30000;
    while ((flowActive || window.__lastFlow === undefined) && performance.now() < u) await sleep(20);
    if (window.__sing) __sing.stop();
    return window.__lastFlow || 'no result';
  }, [pat, feel, shift, Do]));
}
const fmt = r => r && r.results ? `${r.hit}/${r.N} hit, ${r.avg}% · ${r.results.map(x => x.claimed ? x.offsetMs : '—').join(' ')} (window ±${r.win} ms)` : JSON.stringify(r);
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;

async function setup(page, sd) {
  await C.clearOverlays(page);
  await page.evaluate(async sd => { const k = await sdOutputKey(); sdKeyNow = k; sdSave(k, { ms: sd, how: 'measured', heard: 10, gain: null, rig: true, at: Date.now() }); }, sd);
  await C.showPanel(page, 'rhythm'); await C.clearOverlays(page);
}

(async () => {
  const b = await C.chromium.launch({ headless: !REAL, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream'] });
  const volume0 = REAL ? osa('output volume of (get volume settings)') : null, muted0 = REAL ? osa('output muted of (get volume settings)') : null;
  if (REAL) osa('set volume without output muted');
  try {
    const a = await C.openPage(b, {}); await C.signUp(a.page, 'dvflow', 'Flow O');
    const uid = await a.page.evaluate(() => profile.id);
    db(`update public.users set subscription_plan = 'choir', trial_start_date = current_date - 30 where id = '${uid}' returning 1`);
    const state = await a.ctx.storageState(); await a.ctx.close();
    const singer = async (room, fn) => {
      const { ctx, page } = await C.openPage(b, { storageState: state, prepare: c => c.addInitScript(SINGER, [Do, Di, room]) });
      try { await setup(page, Do + Di); await fn(page); } finally { await ctx.close(); }
    };
    if (REAL) for (const vol of VOLUMES) { // LOUD
      osa(`set volume output volume ${vol}`);
      const { ctx, page } = await C.openPage(b, { storageState: state });
      try {
        await C.clearOverlays(page);
        const sd = await page.evaluate(async () => { await initAudio({ noWarmup: true }); const k = await sdOutputKey(); sdKeyNow = k; const r = await sdMeasure({});
          sdSave(k, { ms: r && r.ok ? r.ms : sdReportedMs() + SD_FALLBACK_EXTRA_MS, how: r && r.ok ? 'measured' : 'estimate', heard: r ? r.heard : 0, at: Date.now() });
          return { ok: r && r.ok, ms: r && r.ms, aec: micStream ? micStream.getAudioTracks()[0].getSettings().echoCancellation : null }; });
        console.log(`\n== this Mac's speakers at ${vol} %, nobody there · speaker delay ${JSON.stringify(sd)}`);
        await C.showPanel(page, 'rhythm'); await C.clearOverlays(page);
        for (const feel of FEELS) for (const pat of ['eighths', 'pocket']) for (let k = 1; k <= 2; k++) {
          const r = await take(page, pat, feel, null); out.takes.push({ case: 'real', vol, pat, feel, k, r });
          check(`real ${vol} % ${feel} ${pat} #${k}: 0 hits`, r.results && r.hit === 0, fmt(r));
        }
      } finally { await ctx.close(); }
    }
    if (!REAL && (want('voice') || want('shift'))) await singer(0, async page => {
      for (const feel of FEELS) {
        console.log(`\n== ${feel}: the stand-in voice, no beat in the mic`);
        if (want('voice')) for (const pat of PATTERNS) {
          const r = await take(page, pat, feel, 0); out.takes.push({ case: 'voice', pat, feel, r });
          check(`${feel} ${pat} on the targets: ≥ 90, every target hit`, r.results && r.avg >= 90 && r.hit === r.N, fmt(r));
        }
        if (want('shift')) for (const shift of [-40, 40]) {
          const r = await take(page, 'eighths', feel, shift); out.takes.push({ case: 'shift', shift, feel, r });
          const m = r.results ? mean(r.results.filter(x => x.claimed).map(x => x.offsetMs)) : NaN;
          check(`${feel} eighths ${shift > 0 ? 'late' : 'early'} ${Math.abs(shift)} ms: mean offset ${shift} ± 15`, Math.abs(m - shift) <= 15 && r.hit === r.N, `${Math.round(m)} ms · ${fmt(r)}`);
        }
      }
    });
    if (!REAL && want('beat')) for (const gain of [0.125, 0.58]) {
      const { ctx, page } = await C.openPage(b, { storageState: state, prepare: c => c.addInitScript(LOOP, { D: 120, gain }) });
      try {
        await setup(page, 120);
        console.log(`\n== loop rig, gain ${gain}: the beat alone, nobody there`);
        for (const feel of FEELS) for (const pat of PATTERNS) {
          const r = await take(page, pat, feel, null); out.takes.push({ case: 'beat', gain, pat, feel, r });
          check(`beat ${gain} ${feel} ${pat}: 0 hits`, r.results && r.hit === 0, fmt(r));
        }
      } finally { await ctx.close(); }
    }
    if (!REAL && want('mixed')) for (const room of [0.125, 0.58]) await singer(room, async page => {
      console.log(`\n== the stand-in voice with the beat in the mic at ${room}`);
      for (const feel of FEELS) for (const pat of ['eighths', 'burst', 'pocket']) {
        const r = await take(page, pat, feel, 0); out.takes.push({ case: 'mixed', room, pat, feel, r });
        check(`mixed ${room} ${feel} ${pat}: ≥ 90, every target hit`, r.results && r.avg >= 90 && r.hit === r.N, fmt(r));
      }
    });
  } finally {
    if (REAL && volume0 !== null) { osa(`set volume output volume ${volume0}`); if (muted0 === 'true') osa('set volume with output muted'); }
    await b.close(); C.cleanup();
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (arg('--out')) fs.writeFileSync(arg('--out'), JSON.stringify(out, null, 1));
  process.exit(fail ? 1 : 0);
})();
