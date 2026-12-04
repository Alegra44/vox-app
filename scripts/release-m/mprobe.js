// Release M, part 1 (design/reliability/RELEASE_M.md): one start per tap. Local stack (slow proxy on), the start's first
// await held 1.5 s (initAudio; openRegisterInput for Live Feedback), as in release L's audit (secondtap.js, deleted in part 4: this replaces it).
// Usage: VOX_BACKEND=local NODE_OPTIONS=--require=scripts/localBackend.js node scripts/release-m/mprobe.js [--base <ref>] [case …]
//   cases: counters ticker sampling all   (default: all four; --base master serves master's deploy/ for the contrast)
//
// The probes for what release L's audit found by reading (each must fail on master and pass on the branch):
//   counters  Stay in Key, Emotional Singing, Karaoke: a double tap while the start is held, then 4 s of the run sampled
//             every frame. Fails when the loop runs twice in one frame, the run restarts (its start time changes) or a
//             counter goes down, or more than one start goes through (houseSession: every tool's session). Then "tap, tap, tap" (start,
//             cancel, start again): the same, on the run the third tap started.
//   sampling  Harmony Memory, Bosses, Chaos, Ladder: the same double tap, then the run to its end. Fails when the tick
//             runs twice in a frame (each note sampled twice) or more than one start goes through. Reports each run's
//             frames per note and score next to a single start's (does a score change?); on the branch the double tap
//             cancels, so the comparison run is "tap, tap, tap".
//   breathleave  part 4, Breath ends when you leave (no start held): a hold, 1 s sung, then a real leave (enterPanel);
//             within a frame (two rAFs) no breathLoop call, no ambient, the vocal-load session ended, the button at
//             Start; then 1.5 s of silence (where a hold left going would auto-stop and record): nothing recorded, no XP,
//             no completion. The same for a hold started in silence and left at once. A normal hold, 3 s sung, stopped
//             with the button: recorded as before (score, completion, the result shown).
//   ticker    Entrance & Cutoff: 3 double starts (held), each stopped; counts the AudioWorklet tickers still connected
//             (must be 0) and the most connected at once during a run (must be at most 1).
// The check for all ten tools (Breath and Live Feedback included, unchanged):
//   all       per tool, with the start held 1.5 s:
//             double  a double tap never starts twice (and on the eight, the second tap cancels: nothing running,
//                     sounding or connected, nothing scored or counted, the button back to Start)
//             leave   a tap, then leaving mid-start: nothing running, sounding or connected, nothing scored or counted
//             normal  one tap: the button shows Stop from the tap (the eight), one start, one loop; a stop tap stops it
const C = require('../design-verify/common'), S = require('../design-verify/stage'), CW = require('../design-verify/choir5');
const ARGV = process.argv.slice(2), arg = k => ARGV.includes(k) ? ARGV[ARGV.indexOf(k) + 1] : null;
const BASE = arg('--base'), CASES = ARGV.filter((a, i) => !a.startsWith('--') && ARGV[i - 1] !== '--base');
const want = c => (!CASES.length && c !== 'breathleave') || CASES.includes(c) || CASES.includes('all-cases'); // breathleave: by name (or all-cases)

const INIT = () => {
  window.__hold = { fn: null, ms: 0 }; window.__live = new Set(); window.__wl = new Set(); window.__wlMax = 0;
  for (const K of [AudioBufferSourceNode, OscillatorNode]) {
    const s0 = K.prototype.start;
    K.prototype.start = function (...a) { window.__live.add(this); this.addEventListener('ended', () => window.__live.delete(this)); return s0.apply(this, a); };
  }
  if (window.AudioWorkletNode) { // the tickers: connected from construction until disconnect()
    const W = window.AudioWorkletNode;
    window.AudioWorkletNode = class extends W {
      constructor(...a) { super(...a); window.__wl.add(this); window.__wlMax = Math.max(window.__wlMax, window.__wl.size); }
      disconnect(...a) { window.__wl.delete(this); return super.disconnect(...a); }
    };
  }
};
// in the page, once: counters on the calls that matter, the holds, a per-frame sampler
const HOOK = () => {
  const P = window.__p = { ss: 0, scored: [], calls: {}, dup: {}, last: {} };
  const wrap = (name, f) => { const g = window[name]; if (typeof g !== 'function') return; window[name] = function (...a) { return f(g, this, a); }; };
  wrap('houseSession', (g, th, a) => { P.ss++; return g.apply(th, a); }); // every start's session (singingSession calls it; Live Feedback calls it directly)
  for (const n of ['recordSkillScore', 'registerExerciseCompletion', 'hmSaveBest', 'chSaveBest', 'rdSync'])
    wrap(n, (g, th, a) => { P.scored.push(n); return g.apply(th, a); });
  for (const n of ['stayKeyLoop', 'emotionLoop', 'karaokeLoop', 'hmTick', 'chTick', 'breathLoop', 'lfLoop'])
    wrap(n, (g, th, a) => { // rAF passes every callback of one frame the same timestamp: a repeat is a second chain
      const ts = a[0]; P.calls[n] = (P.calls[n] || 0) + 1;
      if (ts !== undefined && P.last[n] === ts) P.dup[n] = (P.dup[n] || 0) + 1;
      if (ts !== undefined) P.last[n] = ts; return g.apply(th, a); });
  wrap('readRawMic', (g, th, a) => { const buf = g.apply(th, a); if (window.__silent) buf.fill(0); return buf; }); // "without singing"
  for (const name of ['initAudio', 'openRegisterInput']) wrap(name, async (g, th, a) => {
    if (window.__hold.fn === name && window.__hold.ms) { const ms = window.__hold.ms; window.__hold.ms = 0; await new Promise(r => setTimeout(r, ms)); }
    return g.apply(th, a);
  });
};
const RESET = () => { const P = window.__p; P.ss = 0; P.scored = []; P.calls = {}; P.dup = {}; P.last = {}; window.__wlMax = window.__wl.size; };

// per tool: its button, label, running flag, what must not reset during a run (identity / start time), a counter
const train = (key, panel, btn, label, active, hold = 'initAudio', run = 'null', count = '0') =>
  ({ key, btn, label, active, hold, run, count, open: page => page.evaluate(p => { enterPanel(p); window.scrollTo(0, 0); }, panel).then(() => C.sleep(800)) });
const choir = (key, btn, label, active, run, count) => { const tl = CW.TOOLS.find(t => t.key === key);
  return { key, btn, label, active, hold: 'initAudio', run, count, choir: true, open: tl.open }; };
const FRAMES = o => `${o}.cents.reduce((a, c) => a + c.length, 0)`;
const TOOLS = [
  train('breath', 'breath', 'breathStartBtn', 'breathStartLabel', 'breathActive', 'initAudio', 'breathStartTime', 'breathRmsSamples.length'),
  train('livefeedback', 'livefeedback', 'liveFeedbackStartBtn', 'liveFeedbackStartLabel', 'lfActive', 'openRegisterInput'),
  train('staykey', 'staykey', 'stayKeyStartBtn', 'stayKeyStartLabel', 'stayKeyActive', 'initAudio', 'stayKeyStartTime', 'stayKeyTotalFrames'),
  train('emotion', 'emotion', 'emotionStartBtn', 'emotionStartLabel', 'emotionActive', 'initAudio', 'emotionStartTime', 'emotionFrames.length'),
  train('karaoke', 'karaoke', 'karaokeStartBtn', 'karaokeStartLabel', 'karaokeActive', 'initAudio', 'karaokeStartTime', 'karaokeResults.length'),
  choir('timing', 'ttStartBtn', 'ttStartLabel', 'timingTrainer.active', 'timingTrainer.results', 'timingTrainer.results.filter(r => r.claimed).length'),
  choir('hm', 'hmemStartBtn', 'hmemStartLabel', 'harmonyMemory.active', 'harmonyMemory.cents', FRAMES('harmonyMemory')),
  choir('boss', 'cbStartBtn', 'cbStartLabel', 'challenge.active', 'challenge.cents', FRAMES('challenge')),
  choir('chaos', 'cxStartBtn', 'cxStartLabel', 'challenge.active', 'challenge.cents', FRAMES('challenge')),
  choir('ladder', 'tkStartBtn', 'tkStartLabel', 'challenge.active', 'challenge.cents', FRAMES('challenge')),
];
const EIGHT = ['breath', 'livefeedback', 'staykey', 'emotion', 'karaoke', 'timing', 'hm', 'boss', 'chaos', 'ladder'];
const tool = k => TOOLS.find(t => t.key === k);

// arm the page for one tool: its probes, the hold, a per-frame sampler of restarts and counters
const ARM = ({ T, hold }) => {
  window.__T = T; window.__hold = hold ? { fn: T.hold, ms: 1500 } : { fn: null, ms: 0 };
  window.__isActive = new Function(`return !!(${T.active})`); window.__run = new Function(`try{ return ${T.run}; }catch(e){ return null; }`);
  window.__count = new Function(`try{ return ${T.count}; }catch(e){ return 0; }`);
  const s = window.__s = { restarts: 0, drops: 0, run: undefined, count: 0, activeFrames: 0 };
  if (window.__sampler) cancelAnimationFrame(window.__sampler);
  const tick = () => {
    if (window.__isActive()) {
      s.activeFrames++; const r = window.__run(), c = window.__count();
      if (s.run !== undefined && r !== s.run) { s.restarts++; s.count = 0; }
      else if (c < s.count) s.drops++;
      s.run = r; s.count = c;
    } else s.run = undefined;
    window.__sampler = requestAnimationFrame(tick);
  };
  window.__sampler = requestAnimationFrame(tick);
};
const SNAP = () => { const P = window.__p, T = window.__T, lab = document.getElementById(T.label);
  return { active: window.__isActive(), starts: P.ss, scored: P.scored.slice(), dup: Object.values(P.dup).reduce((a, b) => a + b, 0), calls: { ...P.calls },
    sounding: window.__live.size, wl: window.__wl.size, wlMax: window.__wlMax, vl: !!vlRun, choir: typeof choirIsPlaying !== 'undefined' && choirIsPlaying,
    label: lab ? lab.textContent.trim() : null, stopLabel: lab ? [t('action_stop'), t('tt_stop_btn')].includes(lab.textContent.trim()) : null,
    restarts: window.__s.restarts, drops: window.__s.drops, count: window.__count() }; };

let pass = 0, fail = 0; const lines = [], json = [];
const check = (name, ok, got) => { ok ? pass++ : fail++; const l = `  ${ok ? '✓' : '✗'} ${name}${got !== undefined ? '   ' + (typeof got === 'string' ? got : JSON.stringify(got)) : ''}`; lines.push(l); console.log(l); };

(async () => {
  const dir = C.buildDir(BASE);
  console.log(`release M part 1 probes on ${BASE || 'the working copy'}`);
  const b0 = await C.chromium.launch();
  const { ctx, page: p0 } = await C.openPage(b0, { theme: 'light', dir }); await C.signUp(p0, 'dvm');
  const state = await ctx.storageState(); await ctx.close(); await b0.close();
  S.ensureStimuli(); const b = await S.launchMic(S.STIM.steady);
  try {
    const { page } = await C.openPage(b, { theme: 'light', storageState: state, dir, prepare: c => c.addInitScript(INIT) });
    await C.clearOverlays(page); await S.warmMic(page); await page.evaluate(HOOK);
    const tap = T => page.evaluate(id => document.getElementById(id).click(), T.btn);
    const snap = () => page.evaluate(SNAP);
    const settle = async () => { await page.evaluate(() => { stopAllActiveSessions(); if (typeof breathActive !== 'undefined' && breathActive) finishBreathHold(); }); await C.sleep(2500); }; // leaving doesn't end a Breath hold: ended here so it can't score in the next case
    const prep = async (T, hold) => { await settle(); await T.open(page); await page.evaluate(RESET); await page.evaluate(ARM, { T: { ...T, open: undefined }, hold }); await C.sleep(200);
      return page.evaluate(() => ({ sounds: window.__live.size, wl: window.__wl.size })); }; // the page's own worklets (the mic's) are the baseline
    const runToEnd = async (T, ms = 70000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (!(await page.evaluate(() => window.__isActive()))) break; await C.sleep(1000); } };

    if (want('counters')) {
      console.log('\n== counters: Stay in Key, Emotional Singing, Karaoke (double tap while the start is held 1.5 s; then tap, tap, tap)');
      for (const k of ['staykey', 'emotion', 'karaoke']) {
        const T = tool(k);
        for (const seq of ['double', 'tap-cancel-tap']) {
          await prep(T, true);
          await tap(T); await C.sleep(300); await tap(T);
          if (seq === 'tap-cancel-tap') { await C.sleep(300); await tap(T); }
          await C.sleep(4500);
          const s = await snap();
          check(`${k} ${seq}: at most one start`, s.starts <= 1, `starts ${s.starts}`);
          check(`${k} ${seq}: the loop runs once per frame`, s.dup === 0, `frames with a second loop call ${s.dup}`);
          check(`${k} ${seq}: the run never restarts, its counter never goes down`, s.restarts === 0 && s.drops === 0, `restarts ${s.restarts}, drops ${s.drops}, counter ${s.count}`);
          if (seq === 'tap-cancel-tap') check(`${k} ${seq}: the third tap's run is going`, s.active && s.starts === 1, `active ${s.active}`);
          json.push({ case: 'counters', tool: k, seq, ...s });
        }
      }
    }

    if (want('sampling')) {
      console.log('\n== sampling: Harmony Memory, Bosses, Chaos, Ladder (double tap while held; the run to its end; a single start for comparison)');
      for (const k of ['hm', 'boss', 'chaos', 'ladder']) {
        const T = tool(k), res = {};
        for (const seq of ['single', 'double', 'tap-cancel-tap']) {
          await prep(T, true);
          await page.evaluate(k => { if (k === 'hm') harmonyMemory.lastRun = null; else challenge.lastRun[k] = null; }, k); // a cancelled run shows no result, not the last one's
          await tap(T);
          if (seq !== 'single') { await C.sleep(300); await tap(T); }
          if (seq === 'tap-cancel-tap') { await C.sleep(300); await tap(T); }
          await C.sleep(4000);
          const mid = await snap();
          await runToEnd(T);
          const fin = await page.evaluate(k => { const r = k === 'hm' ? harmonyMemory.lastRun : challenge.lastRun[k];
            return r ? { score: r.score, held: r.held, frames: r.cents.map(c => c.length), heard: r.results.filter(x => x && x.heard).length } : null; }, k);
          res[seq] = { mid, fin };
          json.push({ case: 'sampling', tool: k, seq, mid, fin });
          if (seq === 'single') { console.log(`  · ${k} single start: score ${fin && fin.score}, frames per note ${fin && fin.frames.join(' ')}`); continue; }
          check(`${k} ${seq}: at most one start`, mid.starts <= 1, `starts ${mid.starts}`);
          check(`${k} ${seq}: each frame sampled once (one tick chain)`, mid.dup === 0, `frames with a second tick ${mid.dup}`);
          if (fin) console.log(`  · ${k} ${seq}: score ${fin.score} (single ${res.single.fin && res.single.fin.score}), frames per note ${fin.frames.join(' ')}, heard ${fin.heard} (single ${res.single.fin && res.single.fin.heard})`);
          else console.log(`  · ${k} ${seq}: no run finished (the second tap cancelled it)`);
        }
      }
    }

    if (want('breathleave')) {
      console.log('\n== breathleave: part 4, Breath ends when you leave (nothing kept); a normal hold records as before');
      const T = tool('breath');
      const frames2 = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const kept = () => page.evaluate(() => ({ xp: progress.xp || 0, best: progress.bestBreathDuration || 0 }));
      for (const seq of ['sing-1s-leave', 'silent-leave-at-once']) {
        await prep(T, false);
        await page.evaluate(s => { window.__silent = s; }, seq.startsWith('silent'));
        const k0 = await kept();
        await tap(T);
        for (let i = 0; i < 50 && !(await page.evaluate(() => breathActive)); i++) await C.sleep(20); // started (initAudio answered)
        if (seq === 'sing-1s-leave') await C.sleep(1000);
        const before = await page.evaluate(() => ({ active: breathActive, calls: window.__p.calls.breathLoop || 0, amb: voiceAmbientAlpha, vl: !!vlRun }));
        await page.evaluate(() => { window.__c0 = window.__p.calls.breathLoop || 0; enterPanel('exercises'); });
        await frames2();
        const f = await page.evaluate(() => ({ active: breathActive, loopCalls: (window.__p.calls.breathLoop || 0) - window.__c0, amb: +voiceAmbientAlpha.toFixed(4),
          layer: document.getElementById('voiceAmbientLayer').style.background, vl: !!vlRun, label: document.getElementById('breathStartLabel').textContent.trim(),
          listening: document.getElementById('breathStartBtn').classList.contains('listening'), startLabel: t('breath_start_hold_label') }));
        await page.evaluate(() => { window.__silent = true; }); await C.sleep(1500); // a hold still going would auto-stop here
        const after = await page.evaluate(() => ({ active: breathActive, scored: window.__p.scored.slice(), result: document.getElementById('breathResult').style.display }));
        const k1 = await kept();
        console.log(`  · ${seq}: before the leave ${JSON.stringify(before)}`);
        check(`breath ${seq}: within a frame no breathLoop, no ambient, the vocal-load session ended, Start`,
          !f.active && f.loopCalls === 0 && f.amb === 0 && !f.vl && f.label === f.startLabel && !f.listening, f);
        check(`breath ${seq}: nothing recorded (no score, no completion, no result, no XP)`,
          !after.active && !after.scored.length && after.result === 'none' && k1.xp === k0.xp && k1.best === k0.best, { ...after, xp: `${k0.xp}→${k1.xp}`, best: `${k0.best}→${k1.best}` });
        json.push({ case: 'breathleave', seq, before, f, after, k0, k1 });
      }
      await prep(T, false); await page.evaluate(() => { window.__silent = false; });
      await tap(T); await C.sleep(3000); await tap(T); await C.sleep(800);
      const n = await page.evaluate(() => ({ active: breathActive, scored: window.__p.scored.slice(), result: document.getElementById('breathResult').style.display,
        score: document.getElementById('breathAccuracyVal').textContent, label: document.getElementById('breathStartLabel').textContent.trim() }));
      check('breath normal hold, 3 s, stopped with the button: recorded as before (score, completion, result shown)',
        !n.active && n.scored.includes('recordSkillScore') && n.scored.includes('registerExerciseCompletion') && n.result === 'block', n);
      json.push({ case: 'breathleave', seq: 'normal', ...n });
    }

    if (want('ticker')) {
      console.log('\n== ticker: Entrance & Cutoff, 3 double starts (held), each stopped');
      const T = tool('timing'); await prep(T, false);
      const base = await page.evaluate(() => window.__wl.size); let most = 0;
      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => { window.__hold = { fn: 'initAudio', ms: 1500 }; window.__wlMax = window.__wl.size; });
        await tap(T); await C.sleep(300); await tap(T); await C.sleep(4000);
        const s = await snap(); most = Math.max(most, s.wlMax - base);
        if (s.active) await tap(T); // the user's stop
        await C.sleep(1500);
      }
      const left = (await page.evaluate(() => window.__wl.size)) - base;
      check('timing: no ticker left connected after 3 double starts and their stops', left === 0, `connected beyond the page's own ${left}`);
      check('timing: at most one ticker connected during a run', most <= 1, `most at once ${most}`);
      json.push({ case: 'ticker', left, most });
    }

    if (want('all')) {
      console.log('\n== all ten tools, the start held 1.5 s: double tap, leave mid-start, normal start');
      for (const T of TOOLS) {
        const eight = EIGHT.includes(T.key);
        // double: tap, tap 300 ms later; 3 s after
        let base = await prep(T, true);
        await tap(T); await C.sleep(300); await tap(T); await C.sleep(3000);
        let s = await snap();
        check(`${T.key} double tap: never two starts`, s.starts <= 1 && s.dup === 0, `starts ${s.starts}, double frames ${s.dup}`);
        if (eight) check(`${T.key} double tap: cancelled clean (not running, nothing sounding or connected, nothing scored, Start)`,
          !s.active && s.starts === 0 && s.sounding <= base.sounds && s.wl <= base.wl && !s.choir && !s.vl && !s.scored.length && !s.stopLabel,
          { active: s.active, starts: s.starts, sounding: `${s.sounding}/${base.sounds}`, wl: `${s.wl}/${base.wl}`, choir: s.choir, vl: s.vl, scored: s.scored, label: s.label });
        json.push({ case: 'all', tool: T.key, kind: 'double', base, ...s });
        // leave: tap, leave 300 ms later (stopAllActiveSessions, as every panel change does); 3 s after
        base = await prep(T, true);
        await tap(T); await C.sleep(300); await page.evaluate(() => stopAllActiveSessions()); await C.sleep(3000);
        s = await snap();
        check(`${T.key} leave mid-start: nothing running, sounding or connected, nothing scored or counted, Start`,
          !s.active && s.starts === 0 && s.sounding <= base.sounds && s.wl <= base.wl && !s.choir && !s.vl && !s.scored.length && !s.stopLabel,
          { active: s.active, starts: s.starts, sounding: `${s.sounding}/${base.sounds}`, wl: `${s.wl}/${base.wl}`, choir: s.choir, vl: s.vl, scored: s.scored, label: s.label });
        json.push({ case: 'all', tool: T.key, kind: 'leave', base, ...s });
        // normal: one tap (held); the label at 300 ms; 3 s after: one start, one loop; then a stop tap
        base = await prep(T, true);
        await tap(T); await C.sleep(300);
        const early = await snap();
        await C.sleep(2700);
        s = await snap();
        if (eight) check(`${T.key} normal: Stop from the first tap`, early.stopLabel, `label at 300 ms "${early.label}"`);
        check(`${T.key} normal: running, one start, one loop`, s.active && s.starts === 1 && s.dup === 0 && s.restarts === 0, { active: s.active, starts: s.starts, dup: s.dup, restarts: s.restarts });
        await tap(T); await C.sleep(2000);
        const st = await snap();
        check(`${T.key} normal: the stop tap stops it (nothing running or connected, Start)`, !st.active && st.wl <= base.wl && !st.choir && !st.vl && !st.stopLabel,
          { active: st.active, wl: `${st.wl}/${base.wl}`, choir: st.choir, vl: st.vl, label: st.label });
        json.push({ case: 'all', tool: T.key, kind: 'normal', base, early, ...s, afterStop: st });
      }
    }
  } finally { await b.close(); await C.cleanup(); }
  console.log(`\n${pass} passed, ${fail} failed`);
  console.log('JSON ' + JSON.stringify(json));
  process.exit(fail ? 1 : 0);
})().catch(async e => { console.error(e); try { await C.cleanup(); } catch (_) {} process.exit(2); });
