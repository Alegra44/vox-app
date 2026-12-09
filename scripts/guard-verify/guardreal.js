// GUARD.md part b: the guard approaches on this Mac's own speakers and microphone, the echo canceller on, nobody
// singing. The scratch build (scratch/guard: D3's output bus and guard, with window.__guard choosing where the bleed's
// gain comes from). Each page: the build's own speaker-delay measurement first (clicks, then three held chords; stored as
// the app stores it: measured, or the estimate when the clicks aren't heard), then the tool. Approaches (--approaches):
//   off       no guard (the control: what the room's bleed credits)
//   click     D3 as it was: the clicks' gain, off when none measured
//   chord     the held chord's gain, or the cautious default (--def) when none measured, the larger of the two (max)
//   leadin    learned in the take's lead-in (the count-in with a pad of the first chord; Arena gets a 4-beat lead-in):
//             the --q quantile of mic ÷ predicted bleed, at most --cap; none learned → --def
// LOUD with --real (the system output volume set to each of --volumes, put back at exit; a visible window). Without
// --real: the loop rig (bleed.js's LOOP, --gains, headless, silent), for checking the mechanics.
// Part d (2026-12-09): --room <decay s> adds a room to the loop rig: the looped output through a convolver, a direct
// path plus a noise tail decaying 60 dB in <decay> (--drr dB: direct to reverberant energy, default 0), scaled so a held
// tone comes back at the gain (sqrt(Σh²) = 1). Approaches for part d: tail (chord + the prediction following a decay
// of --tail s), arena (chord + Arena's note gate, --arena-min share), both. Per take: the frames that passed the guard
// with a level over 0.012 (leaked), and Arena's heard frames, readings and dropped notes.
// A throwaway account on the LOCAL stack (choir plan, level 10), deleted at exit.
// Usage: VOX_BACKEND=local NODE_OPTIONS=… node scripts/guard-verify/guardreal.js [--real --volumes 50,100 | --gains 0.3]
//   [--approaches off,chord,leadin] [--def 0.3] [--cap 0.6] [--q 0.2] [--sd-stream app|aecoff] [--tools …] [--runs 2] [--ref scratch/guard] [--out <json>]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local') { console.error('guardreal.js runs against the local Supabase stack only'); process.exit(2); }
const fs = require('fs');
const C = require('../design-verify/common'), { db } = require('../choir-verify/testAccounts');
const { execFileSync } = require('child_process');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const REF = arg('--ref') || 'scratch/guard', RUNS = +(arg('--runs') || 2), D = 120, REAL = process.argv.includes('--real');
const LEVELS = REAL ? (arg('--volumes') || '50,100').split(',').map(Number) : (arg('--gains') || '0.3').split(',').map(Number);
const DEF = +(arg('--def') || 0.3), CAP = +(arg('--cap') || 0.6), Q = +(arg('--q') || 0.2), SDS = arg('--sd-stream') || 'app';
const AHEAD = +(arg('--ahead') || 100), ROOM = +(arg('--room') || 0), DRR = +(arg('--drr') || 0), TAIL = +(arg('--tail') || 0.6), AMIN = +(arg('--arena-min') || 0.3);
const APPROACHES = { off: { mode: 'off' }, click: { mode: 'click' }, chord: { mode: 'chord', def: DEF, max: true },
  tail: { mode: 'chord', def: DEF, max: true, tail: TAIL }, arena: { mode: 'chord', def: DEF, max: true, arenaMin: AMIN },
  both: { mode: 'chord', def: DEF, max: true, tail: TAIL, arenaMin: AMIN },
  ahead: { mode: 'chord', def: DEF, max: true, ahead: AHEAD }, aheadarena: { mode: 'chord', def: DEF, max: true, ahead: AHEAD, arenaMin: AMIN },
  leadin: { mode: 'leadin', def: DEF, q: Q, cap: CAP, pad: true, arenaLeadIn: true } };
const ONLY = arg('--tools') ? arg('--tools').split(',') : null;
const NAMES = (arg('--approaches') || 'off,chord,leadin').split(',');
const osa = cmd => execFileSync('osascript', ['-e', cmd]).toString().trim();

// loopmic.js's LOOP with a gain on the loop
const LOOP = ({ D, gain, room, drr }) => {
  const AC = window.AudioContext, conn = AudioNode.prototype.connect;
  let synth = null, dest = null, app = null;
  const ensure = () => {
    if (synth) return;
    synth = new AC(); dest = synth.createMediaStreamDestination();
    const n = synth.sampleRate * 2, nb = synth.createBuffer(1, n, synth.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.001 * Math.sqrt(3);
    const ns = synth.createBufferSource(); ns.buffer = nb; ns.loop = true; conn.call(ns, dest); ns.start();
  };
  const link = () => {
    if (!app || !synth || app.__linked || gain === 0) return;
    app.__linked = true;
    const src = synth.createMediaStreamSource(app.__tap.stream), dl = synth.createDelay(2), g = synth.createGain();
    dl.delayTime.value = D / 1000; g.gain.value = gain; conn.call(src, dl);
    if (room > 0) { // part d: the room, a direct path and a decaying noise tail (seeded: the same room every page)
      const sr = synth.sampleRate, n = Math.round(sr * room * 1.2), ir = synth.createBuffer(1, n, sr), h = ir.getChannelData(0);
      let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
      let tail = 0; const t0 = Math.round(sr * 0.003);
      for (let i = t0; i < n; i++) { h[i] = rnd() * Math.pow(10, -3 * (i - t0) / sr / room); tail += h[i] * h[i]; }
      const dE = Math.pow(10, drr / 10) * tail; h[0] = Math.sqrt(dE); // direct : reverberant energy = drr dB
      let e = 0; for (let i = 0; i < n; i++) e += h[i] * h[i]; const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) h[i] *= k;
      const cv = synth.createConvolver(); cv.normalize = false; cv.buffer = ir; conn.call(dl, cv); conn.call(cv, g);
    } else conn.call(dl, g);
    conn.call(g, dest);
  };
  window.AudioContext = function (...a) {
    const ctx = new AC(...a);
    if (!app) { app = ctx; ctx.__tap = ctx.createMediaStreamDestination(); window.__appCtx = ctx; ensure(); link(); }
    return ctx;
  };
  window.AudioContext.prototype = AC.prototype; window.webkitAudioContext = window.AudioContext;
  AudioNode.prototype.connect = function (dst, ...r) {
    const out = conn.call(this, dst, ...r);
    if (app && this.context === app && dst === app.destination) conn.call(this, app.__tap);
    return out;
  };
  navigator.mediaDevices.getUserMedia = async () => { ensure(); if (synth.state !== 'running') await synth.resume(); link(); return new MediaStream(dest.stream.getAudioTracks().map(t => t.clone())); };
};

const TOOLS = {
  entrance: { panel: 'partrehearsal', start: () => { timingTrainer.mode = 'entrance'; return startTimingTrainer(); }, busy: () => timingTrainer.active,
    read: () => { const c = timingTrainer.results.filter(r => r.claimed); return { credited: `${c.length}/${timingTrainer.results.length}`, accuracy: c.length ? Math.round(c.reduce((a, r) => a + r.accuracy, 0) / c.length) : 0, bleedHits: timingTrainer.bleedHits, bleedNote: (document.getElementById('ttResults').textContent || '').includes(t('tt_bleed')) }; } },
  cutoff: { panel: 'partrehearsal', start: () => { timingTrainer.mode = 'cutoff'; return startTimingTrainer(); }, busy: () => timingTrainer.active,
    read: () => { const c = timingTrainer.results.filter(r => r.claimed); return { credited: `${c.length}/${timingTrainer.results.length}`, accuracy: c.length ? Math.round(c.reduce((a, r) => a + r.accuracy, 0) / c.length) : 0, bleedHits: timingTrainer.bleedHits }; } },
  arena: { panel: 'arcade', start: () => startHarmonyArena(), busy: () => harmonyActive,
    read: () => { const o = {}; document.querySelectorAll('[id^="harmony"][id$="Val"]').forEach(e => { if (e.offsetParent !== null || e.textContent) o[e.id.replace(/^harmony|Val$/g, '')] = e.textContent.trim(); }); return o; } },
  memory: { panel: 'partrehearsal', start: () => startHarmonyMemory(), busy: () => harmonyMemory.active,
    read: () => { const r = harmonyMemory.lastRun; return r ? { held: `${r.held}/${r.notes.length}`, score: r.score, passed: r.passed } : { run: 'none' }; } },
  rhythm: { panel: 'rhythm', start: () => document.getElementById('rhythmStartBtn').click(), busy: () => rhythmActive,
    read: () => { const c = rhythmResults.filter(r => r.claimed); return { credited: `${c.length}/${rhythmResults.length}`, accuracy: Math.round(rhythmResults.reduce((a, r) => a + (r.accuracy || 0), 0) / Math.max(1, rhythmResults.length)) }; } },
};

(async () => {
  const dir = C.buildDir(REF), res = { room: ROOM, drr: DRR, tail: TAIL, arenaMin: AMIN, ref: REF, real: REAL, def: DEF, cap: CAP, q: Q, sdStream: SDS, runs: RUNS, cells: [] };
  const b = await C.chromium.launch({ headless: !REAL, args: ['--autoplay-policy=no-user-gesture-required', ...(REAL ? ['--use-fake-ui-for-media-stream'] : [])] });
  const volume0 = REAL ? osa('output volume of (get volume settings)') : null, muted0 = REAL ? osa('output muted of (get volume settings)') : null;
  if (REAL) osa('set volume without output muted');
  try {
    const { ctx: c0, page: p0 } = await C.openPage(b, { dir }); await C.signUp(p0, 'dvguard', 'Guard Check');
    const uid = await p0.evaluate(() => profile.id);
    db(`update public.users set subscription_plan = 'choir', trial_start_date = current_date - 30 where id = '${uid}' returning 1`);
    db(`update public.user_progress set xp = 1000 where user_id = '${uid}' returning 1`);
    const state = await c0.storageState(); await c0.close();
    console.log(`== the guard, nobody singing · ${REAL ? 'this Mac, volumes ' + LEVELS.join('/') : 'the loop rig, gains ' + LEVELS.join('/') + (ROOM ? `, room ${ROOM} s drr ${DRR} dB` : ', no room')} · build ${REF} · def ${DEF} cap ${CAP} q ${Q} sd ${SDS} · ${RUNS} runs`);
    for (const lvl of LEVELS) for (const name of NAMES) for (const [key, tool] of Object.entries(TOOLS)) for (let k = 0; k < RUNS; k++) {
      if (ONLY && !ONLY.includes(key)) continue;
      if (REAL) osa(`set volume output volume ${lvl}`);
      const cfg = { ...APPROACHES[name], sdStream: SDS };
      const { ctx, page } = await C.openPage(b, { dir, storageState: state, prepare: async c => { await c.addInitScript(g => { window.__guard = g; }, cfg); if (!REAL) await c.addInitScript(LOOP, { D, gain: lvl, room: ROOM, drr: DRR }); } });
      let r;
      try {
        await C.clearOverlays(page);
        const sd = await page.evaluate(async () => { // the measurement, stored as the app stores it
          const k = await sdOutputKey(); await initAudio(); const r = await sdMeasure({}); sdKeyNow = k;
          sdSave(k, r && r.ok ? { ms: r.ms, how: 'measured', heard: r.heard, gain: r.gain || null, chordGain: r.chordGain, at: Date.now() } : { how: 'estimate', heard: r ? r.heard : 0, gain: null, chordGain: r && r.chordGain, at: Date.now() });
          return r && { ok: r.ok, ms: r.ms, heard: r.heard, gain: r.gain, chordGain: r.chordGain, chordMs: r.chordMs, delayUsed: sdDelayMs() };
        });
        await C.showPanel(page, tool.panel); await C.clearOverlays(page);
        await page.evaluate(() => { // part d: the frames the guard let through with a level (leaked: nobody sings)
          const ob = window.overBleed; window.__leak = { calls: 0, passed: 0 };
          window.__leak.first = []; window.__leak.histGapMaxMs = 0;
          window.overBleed = function (raw) { const v = ob(raw); window.__leak.calls++;
            const rms = computeRMS(raw);
            if (v && rms > 0.012) { window.__leak.passed++;
              if (window.__leak.first.length < 25) { const t = audioCtx.currentTime, at = t - sdDelayMs() / 1000, near = bleedHist.filter(h => Math.abs(h.t - at) <= 0.05);
                let gap = 0; for (let i = 1; i < bleedHist.length; i++) gap = Math.max(gap, bleedHist[i].t - bleedHist[i - 1].t);
                window.__leak.first.push({ t: +t.toFixed(3), rms: +rms.toFixed(4), pred: +bleedPredicted(t).toFixed(4), g: +guardGain(sdStored()).toFixed(3), near: near.length, histGapMs: Math.round(gap * 1000), outNow: bleedHist.length ? +bleedHist[bleedHist.length - 1].r.toFixed(4) : null }); } }
            return v; };
          window.__arenaDropped = 0; });
        await page.evaluate(`(${tool.start})()`);
        const t0 = Date.now();
        await page.waitForFunction(`(${tool.busy})()`, null, { timeout: 15000 }).catch(() => {});
        await page.waitForFunction(`!(${tool.busy})()`, null, { timeout: 90000 }).catch(() => {});
        await C.sleep(800);
        r = await page.evaluate(`(${tool.read})()`); r.secs = Math.round((Date.now() - t0) / 1000); r.sd = sd;
        r.leak = await page.evaluate(() => ({ ...window.__leak, ...(key => key ? {} : {})(), arena: typeof harmonyHeardFrames !== 'undefined' ? { heard: harmonyHeardFrames, total: harmonyTotalFrames, readings: harmonyCentsSamples.length, dropped: window.__arenaDropped || 0 } : null }));
        r.used = await page.evaluate(() => ({ gain: +guardGain(sdStored()).toFixed(4), learned: window.__bleedLearn ? { g: window.__bleedLearn.g, n: window.__bleedLearn.n || window.__bleedLearn.r.length } : null }));
        if (REAL) r.aec = await page.evaluate(() => micStream ? micStream.getAudioTracks()[0].getSettings().echoCancellation : null);
      } catch (e) { r = { error: String(e).split('\n')[0].slice(0, 120) }; }
      finally { await ctx.close(); }
      res.cells.push({ approach: name, level: lvl, tool: key, run: k + 1, ...r });
      console.log(`${name.padEnd(6)} ${REAL ? 'vol' : 'gain'} ${String(lvl).padEnd(4)} ${key.padEnd(8)} #${k + 1}: ${JSON.stringify(r)}`);
    }
  } finally { if (REAL && volume0 !== null) { osa(`set volume output volume ${volume0}`); if (muted0 === 'true') osa('set volume with output muted'); } await b.close(); C.cleanup(); }
  if (arg('--out')) fs.writeFileSync(arg('--out'), JSON.stringify(res, null, 1));
  // summary: credited per approach × level × tool
  const credit = c => c.credited || c.held || c.Acc || c.error;
  console.log('\n== summary (each run: credited / held / Arena accuracy)');
  for (const lvl of LEVELS) for (const name of NAMES) console.log(`${String(lvl).padEnd(4)} ${name.padEnd(6)} ` + Object.keys(TOOLS).filter(t => !ONLY || ONLY.includes(t)).map(t => `${t} ${res.cells.filter(c => c.level === lvl && c.approach === name && c.tool === t).map(credit).join(',')}`).join(' · '));
})();
