// Release L's audit, follow-up (user, 2026-12-02; report only, no fixes): what a second tap on a tool's Start/Stop toggle
// does while the first start is still in its await (the toggle is `if(active) stop(); else start();` and `active` is set
// only after the await). Per tool, two windows:
//   natural  the second tap 40 ms after the first (no hold: the await is as long as it is)
//   held     the start's first await held 1.5 s (initAudio, or openRegisterInput for Live Feedback), second tap at 300 ms
// Measured 3 s after the first tap: is the tool running, how many starts got past their await (singingSession calls,
// backing-pad starts), sounds playing (live oscillators + buffer sources), the vocal-load session; then one tap on
// the toggle (the user's "stop") and, 2 s later, the same again (anything left running or sounding = a stuck second
// start); then a third tap (does the tool start again?) and a stop.
// Usage: [VOX_BACKEND=local …] node scripts/stopcheck/secondtap.js [tool …]   (DV_URL=<site> for production)
const C = require('../design-verify/common'), S = require('../design-verify/stage'), CW = require('../design-verify/choir5');

const INIT = () => {
  window.__hold = { fn: null, ms: 0 }; window.__live = new Set(); window.__ss = 0; window.__pad = 0;
  for (const K of [AudioBufferSourceNode, OscillatorNode]) {
    const s0 = K.prototype.start, p0 = K.prototype.stop;
    K.prototype.start = function (...a) { window.__live.add(this); this.addEventListener('ended', () => window.__live.delete(this)); return s0.apply(this, a); };
  }
};
const HOOK = () => {
  const ss = singingSession; window.singingSession = function () { window.__ss++; return ss.apply(this, arguments); };
  const pad = playBackingPad; window.playBackingPad = function () { window.__pad++; return pad.apply(this, arguments); };
  for (const name of ['initAudio', 'openRegisterInput']) {
    const f = window[name];
    window[name] = async function (...a) {
      if (window.__hold.fn === name && window.__hold.ms) { const ms = window.__hold.ms; window.__hold.ms = 0; await new Promise(r => setTimeout(r, ms)); }
      return f.apply(this, a);
    };
  }
};
const SAMPLE = () => ({ active: (window.__probeActive || (() => null))(), starts: window.__ss, pads: window.__pad, sounding: window.__live.size,
  vl: !!vlRun, label: (document.getElementById(window.__probeBtn) || {}).textContent?.trim().slice(0, 40) });

const train = (key, panel, btn, active, hold = 'initAudio') => ({ key, btn, active, hold,
  open: page => page.evaluate(p => { enterPanel(p); window.scrollTo(0, 0); }, panel).then(() => C.sleep(800)) });
const choir = (key, btn, active) => { const tl = CW.TOOLS.find(t => t.key === key); return { key, btn, active, hold: 'initAudio', open: tl.open }; };
const TOOLS = [
  train('breath', 'breath', 'breathStartBtn', 'breathActive'),
  train('staykey', 'staykey', 'stayKeyStartBtn', 'stayKeyActive'),
  train('emotion', 'emotion', 'emotionStartBtn', 'emotionActive'),
  train('karaoke', 'karaoke', 'karaokeStartBtn', 'karaokeActive'),
  train('livefeedback', 'livefeedback', 'liveFeedbackStartBtn', 'lfActive', 'openRegisterInput'),
  choir('timing', 'ttStartBtn', 'timingTrainer.active'),
  choir('hm', 'hmemStartBtn', 'harmonyMemory.active'),
  choir('boss', 'cbStartBtn', 'challenge.active'),
  choir('chaos', 'cxStartBtn', 'challenge.active'),
  choir('ladder', 'tkStartBtn', 'challenge.active'),
];

(async () => {
  const only = process.argv.slice(2);
  const b0 = await C.chromium.launch();
  const { ctx, page: p0 } = await C.openPage(b0, { theme: 'light' }); await C.signUp(p0, 'dvst');
  const state = await ctx.storageState(); await ctx.close(); await b0.close();
  S.ensureStimuli(); const b = await S.launchMic(S.STIM.steady);
  const out = [];
  try {
    const { page } = await C.openPage(b, { theme: 'light', storageState: state, prepare: c => c.addInitScript(INIT) });
    await C.clearOverlays(page); await S.warmMic(page); await page.evaluate(HOOK);
    for (const T of TOOLS.filter(t => !only.length || only.includes(t.key))) for (const win of ['natural', 'held']) {
      await page.evaluate(() => stopAllActiveSessions()); await C.sleep(2500);
      await T.open(page);
      await page.evaluate(({ btn, active, hold, win }) => {
        window.__probeBtn = btn; window.__probeActive = new Function(`return !!(${active})`);
        window.__ss = 0; window.__pad = 0; window.__hold = win === 'held' ? { fn: hold, ms: 1500 } : { fn: null, ms: 0 };
      }, { btn: T.btn, active: T.active, hold: T.hold, win });
      const base = await page.evaluate(() => window.__live.size);
      const tap = () => page.evaluate(id => document.getElementById(id).click(), T.btn);
      await tap(); await C.sleep(win === 'held' ? 300 : 40);
      const atSecond = await page.evaluate(SAMPLE);
      await tap(); await C.sleep(win === 'held' ? 2700 : 2960);
      const after3 = await page.evaluate(SAMPLE);
      await tap(); await C.sleep(2000);                      // the user's stop
      const afterStop = await page.evaluate(SAMPLE);
      await tap(); await C.sleep(2500);                      // does it start again?
      const again = await page.evaluate(SAMPLE);
      await tap(); await C.sleep(1500);
      const end = await page.evaluate(SAMPLE);
      const r = { tool: T.key, win, base, atSecond, after3, afterStop, again, end };
      const notes = [];
      if (after3.starts > 1 || after3.pads > 1) notes.push(`${Math.max(after3.starts, after3.pads)} starts got through`);
      if (!after3.active) notes.push('not running 3 s after the first tap');
      if (afterStop.active) notes.push('still running after a stop tap');
      if (afterStop.sounding > base) notes.push(`${afterStop.sounding - base} sounds still playing after the stop tap`);
      if (afterStop.vl) notes.push('vocal-load session still open after the stop tap');
      if (!again.active) notes.push('a later tap did not start it again');
      if (end.active || end.sounding > base) notes.push(`after the final stop: ${end.active ? 'running' : ''} ${end.sounding - base} sounding`);
      r.notes = notes; out.push(r);
      console.log(`${T.key.padEnd(13)} ${win.padEnd(8)} ${notes.length ? notes.join('; ') : 'clean (one start, the stop tap stops it)'}`);
      console.log(`     at 2nd tap ${JSON.stringify(atSecond)}\n     3 s ${JSON.stringify(after3)}\n     after stop ${JSON.stringify(afterStop)}\n     again ${JSON.stringify(again)}\n     end ${JSON.stringify(end)}`);
    }
  } finally { await b.close(); await C.cleanup(); }
  console.log('JSON ' + JSON.stringify(out));
})().catch(e => { console.error(e); process.exit(1); });
