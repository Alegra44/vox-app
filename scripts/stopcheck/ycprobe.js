// STOPCHECK: what runs after a Your Choir take is started and stopped the way stopcheck's "starts again" step does it
// (Start, wait until it's busy, stopAllActiveSessions, wait until the recording is gone), sampled every 0.5 s for 20 s:
// the take, the choir playback and its oscillators, the vocal-load session and the calls feeding it.
// Usage (local stack): VOX_BACKEND=local NODE_OPTIONS=--require=scripts/localBackend.js node scripts/stopcheck/ycprobe.js
// --cases [--base <ref>]: release L's windows (ycwindows.js): a stop and a leave in each window of a take's start, a
// double tap, the window stopcheck hits, and a normal take; --base serves that git ref's deploy/ (master, for contrast).
const C = require('../design-verify/common'), S = require('../design-verify/stage'), CW = require('../design-verify/choir5'), VT = require('../vocal-load-verify/vltrace');
const ARGV = process.argv, arg = k => ARGV.includes(k) ? ARGV[ARGV.indexOf(k) + 1] : null;
if (ARGV.includes('--cases')) { require('./ycwindows')(arg('--base')).catch(e => { console.error(e); process.exit(1); }); return; }
(async () => {
  const b0 = await C.chromium.launch();
  const { ctx, page: p0 } = await C.openPage(b0, { theme: 'light' }); await C.signUp(p0, 'dvc');
  const state = await ctx.storageState(); await ctx.close(); await b0.close();
  S.ensureStimuli(); const b = await S.launchMic(S.STIM.steady);
  try {
    const { page } = await C.openPage(b, { theme: 'light', storageState: state, prepare: c => c.addInitScript(VT.INIT) });
    await C.clearOverlays(page); await S.warmMic(page);
    const yc = CW.TOOLS.find(t => t.key === 'yctake');
    await page.evaluate(() => { window.__vlc = 0; const f = vlFeed; window.vlFeed = function () { window.__vlc++; return f.apply(this, arguments); };
      const sc = window.stopChoir; window.__stops = []; window.stopChoir = function () { window.__stops.push(Math.round(performance.now())); return sc.apply(this, arguments); }; });
    for (const round of [1, 2]) {
      await yc.open(page); await C.sleep(500); await VT.take(page);
      const t0 = await page.evaluate(() => performance.now());
      await yc.act(page);
      await page.waitForFunction(`(${yc.busy})()`, null, { timeout: 6000 }).catch(() => {});
      await page.evaluate(() => stopAllActiveSessions());
      const tStop = await page.evaluate(() => performance.now());
      console.log(`round ${round}: busy after ${Math.round(tStop - t0)} ms, stopAllActiveSessions`);
      for (let i = 0; i < 40; i++) {
        const s = await page.evaluate(() => ({ rec: yourChoir.recording ? (yourChoir.recording.cancelled ? 'cancelled' : 'recording') + '/' + (yourChoir.recording.recorder ? yourChoir.recording.recorder.state : 'no recorder') : null,
          playing: !!yourChoir.playing, choir: choirIsPlaying, osc: choirActiveOscillators.length, vlRun: vlRun ? (vlRun.ready ? 'ready' : 'waiting') : null, feeds: window.__vlc, panel: (document.querySelector('section.panel.active') || {}).id }));
        console.log(`  +${(i * 0.5).toFixed(1)} s ${JSON.stringify(s)}`);
        await C.sleep(500);
      }
      console.log(VT.format(await VT.take(page)));
      console.log('  stopChoir calls at', await page.evaluate(t => window.__stops.map(x => Math.round(x - t)), t0));
      await page.evaluate(() => stopAllActiveSessions()); await C.sleep(2000);
    }
  } finally { await b.close(); await C.cleanup(); }
})().catch(e => { console.error(e); process.exit(1); });
