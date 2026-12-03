// Release L, part 1 (design/reliability/RELEASE_L.md): a Your Choir take stopped while it starts stops. Run through
// ycprobe.js --cases [--base <ref>] on the local stack (slow proxy on).
// Each window of the start is held open on purpose so the stop lands in it:
//   decodes   another part's take exists and audioCtx.decodeAudioData is held 2 s
//   recorder  MediaRecorder.start (so the recorder's start event, ycRecord's onStart) is held 1.5 s
//   playchoir playChoir resolves 1.5 s after it has scheduled the choir (the chain's await)
// In each, a stop (the Stop button) and a leave (stopAllActiveSessions, as stopcheck does); then a double tap on Record
// during the decodes, and a damaged take stored for another part (Record fails cleanly; once it is deleted Record
// records). Each stop case is sampled 1 s after the stop and again 6 s after (once every hold has let go): no
// MediaRecorder recording, no oscillator or buffer source playing, the vocal-load session ended (vlRun null, vlFeed no
// longer called), the status "nothing was saved", no take saved for the part (memory and localStorage).
// Then: the window stopcheck's "starts again" step hits (Record, wait until busy, stopAllActiveSessions: what exists at
// that moment), 5 times; and a normal take, recorded to the end, saved and played back.
const C = require('../design-verify/common'), S = require('../design-verify/stage'), CW = require('../design-verify/choir5');

const INIT = () => {
  window.__h = { decode: 0, start: 0, pc: 0 };       // the holds (ms), set per case
  window.__held = { decode: 0, start: 0, pc: 0 };    // how often each hold has been entered
  window.__recs = []; window.__live = new Set(); window.__vlc = 0; window.__countIn = 0;
  const st = MediaRecorder.prototype.start;
  MediaRecorder.prototype.start = function (...a) {
    window.__recs.push(this);
    if (!window.__h.start) return st.apply(this, a);
    window.__held.start++; setTimeout(() => st.apply(this, a), window.__h.start);
  };
  for (const K of [AudioBufferSourceNode, OscillatorNode]) {
    const s0 = K.prototype.start;
    K.prototype.start = function (...a) { window.__live.add(this); this.addEventListener('ended', () => window.__live.delete(this)); return s0.apply(this, a); };
  }
};
// After the app has loaded: its own functions (the page's classic script: a global function is a window property).
const HOOK = () => {
  const f = vlFeed; window.vlFeed = function () { window.__vlc++; return f.apply(this, arguments); };
  const ci = scheduleRehearsalCountIn; window.scheduleRehearsalCountIn = function () { window.__countIn++; return ci.apply(this, arguments); };
  const pc = playChoir; window.playChoir = async function (...a) {
    const r = await pc.apply(this, a);
    if (window.__h.pc) { window.__held.pc++; await new Promise(res => setTimeout(res, window.__h.pc)); }
    return r;
  };
  const d = audioCtx.decodeAudioData.bind(audioCtx);
  audioCtx.decodeAudioData = (...a) => window.__h.decode ? (window.__held.decode++, new Promise(res => setTimeout(res, window.__h.decode)).then(() => d(...a))) : d(...a);
  // another part's take (Soprano), 2 s of quiet, so Alto's take has one to decode
  const sr = 8000, n = sr * 2, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  let bin = ''; new Uint8Array(buf).forEach(b => { bin += String.fromCharCode(b); });
  window.__sopTake = { base64: 'data:audio/wav;base64,' + btoa(bin), mimeType: 'audio/wav', recordedAt: new Date().toISOString(), lead: 0, delayMs: 0, peak: 0.01, dur: 2 };
};
// One sample of everything that must be off once the take is stopped.
const SAMPLE = async () => {
  const vlc0 = window.__vlc; await new Promise(r => setTimeout(r, 300));
  const saved = !!(ycAll()[currentSongId] || {}).Alto;
  let stored = false; try { stored = !!((JSON.parse(localStorage.getItem(YC_STORE_KEY)) || {})[currentSongId] || {}).Alto; } catch (e) {}
  return { recording: window.__recs.filter(r => r.state === 'recording').length, sources: [...window.__live].filter(n => !choirActiveOscillators.includes(n)).length,
    osc: choirActiveOscillators.filter(o => window.__live.has(o)).length, // sounding ones: a take that ran to its end leaves ended ones in the array (master too)
    choir: !!choirIsPlaying, vlRun: !!vlRun, feeds: window.__vlc - vlc0, status: (document.getElementById('ycStatus') || {}).textContent || '',
    saved: saved || stored, take: yourChoir.recording ? 'recording' : yourChoir.starting ? 'starting' : null, countIn: window.__countIn,
    recorders: window.__recs.length, held: { ...window.__held } };
};
const okSample = (s, cancelled, final) => {
  const bad = [];
  if (s.recording) bad.push(`${s.recording} recorder recording`);
  if (s.sources || s.osc || s.choir) bad.push(`playing: ${s.sources} sources, ${s.osc} choir oscillators${s.choir ? ', choirIsPlaying' : ''}`);
  if (s.vlRun || s.feeds) bad.push(`vocal load: ${s.vlRun ? 'session open' : 'no session'}, ${s.feeds} feeds in 300 ms`);
  if (s.status !== cancelled) bad.push(`status "${s.status}"`);
  if (s.saved) bad.push('a take saved');
  if (final && s.take) bad.push(`still ${s.take}`);
  return bad;
};

module.exports = async function (base) {
  const dir = C.buildDir(base);
  console.log(`Your Choir start windows on ${base || 'the working copy'} (${C.PAGE_URL || ''})`);
  const b0 = await C.chromium.launch();
  const { ctx, page: p0 } = await C.openPage(b0, { theme: 'light', dir }); await C.signUp(p0, 'dvc');
  const state = await ctx.storageState(); await ctx.close(); await b0.close();
  S.ensureStimuli(); const b = await S.launchMic(S.STIM.steady);
  const out = { cases: [], stopcheck: [], normal: null };
  try {
    const { page } = await C.openPage(b, { theme: 'light', dir, storageState: state, prepare: c => c.addInitScript(INIT) });
    await C.clearOverlays(page); await S.warmMic(page);
    await page.evaluate(HOOK);
    const cancelled = await page.evaluate(() => t('yc_cancelled'));
    const yc = CW.TOOLS.find(t => t.key === 'yctake');
    const reset = async (holds) => {
      await page.evaluate(() => stopAllActiveSessions()); await C.sleep(1500);
      await yc.open(page);
      await page.evaluate(h => {
        Object.assign(window.__h, h); window.__held = { decode: 0, start: 0, pc: 0 }; window.__recs = []; window.__countIn = 0;
        const all = ycAll(); all[currentSongId] = { Soprano: window.__sopTake }; ycPersist(); yourChoir.buffers = {};
        ycSetStatus(''); renderYourChoir();
      }, holds);
    };
    const WIN = {
      decodes: { holds: { decode: 2000, start: 0, pc: 0 }, until: () => window.__held.decode > 0 },
      recorder: { holds: { decode: 0, start: 1500, pc: 0 }, until: () => window.__held.start > 0 },
      playchoir: { holds: { decode: 0, start: 0, pc: 1500 }, until: () => window.__held.pc > 0 },
    };
    for (const [win, w] of Object.entries(WIN)) for (const how of ['stop', 'leave']) {
      await reset(w.holds);
      await yc.act(page);
      const reached = await page.waitForFunction(`(${w.until})()`, null, { timeout: 15000 }).then(() => true, () => false);
      const at = await page.evaluate(() => ({ take: yourChoir.recording ? 'recording' : yourChoir.starting ? 'starting' : null,
        recorder: yourChoir.recording && yourChoir.recording.recorder ? yourChoir.recording.recorder.state : null, choir: !!choirIsPlaying }));
      if (how === 'stop') await page.evaluate(() => document.getElementById('ycStopBtn').click());
      else await page.evaluate(() => stopAllActiveSessions());
      await C.sleep(700); const s1 = await page.evaluate(SAMPLE);           // 1 s after (the sample takes 300 ms)
      await C.sleep(4700); const s6 = await page.evaluate(SAMPLE);          // 6 s after: every hold has let go
      const bad = [...okSample(s1, cancelled, false).map(x => '1 s: ' + x), ...okSample(s6, cancelled, true).map(x => '6 s: ' + x)];
      if (s6.countIn) bad.push(`count-in scheduled ${s6.countIn}x`);
      const r = { win, how, reached, at, s1, s6, pass: reached && !bad.length, bad };
      out.cases.push(r);
      console.log(`${r.pass ? 'PASS' : 'FAIL'} ${win.padEnd(9)} ${how.padEnd(5)} at stop ${JSON.stringify(at)}${bad.length ? '\n     ' + bad.join('\n     ') : ''}`);
      console.log(`     1 s ${JSON.stringify(s1)}\n     6 s ${JSON.stringify(s6)}`);
    }
    { // the double tap: a second tap on Record while the first take is still decoding the other parts' takes
      await reset({ decode: 2000, start: 0, pc: 0 });
      await yc.act(page);
      await page.waitForFunction(() => window.__held.decode > 0, null, { timeout: 15000 }).catch(() => {});
      await page.evaluate(() => { const b = document.querySelector('#ycParts [data-yc-rec="Alto"]'); if (b && !b.disabled) b.click(); });
      await page.waitForFunction(() => yourChoir.recording && yourChoir.recording.recorder && yourChoir.recording.recorder.state === 'recording', null, { timeout: 15000 }).catch(() => {});
      await C.sleep(2500);
      const during = await page.evaluate(() => ({ recorders: window.__recs.length, recording: window.__recs.filter(r => r.state === 'recording').length, decodes: window.__held.decode }));
      await page.evaluate(() => document.getElementById('ycStopBtn').click());
      await C.sleep(700); const s1 = await page.evaluate(SAMPLE);
      await C.sleep(4700); const s6 = await page.evaluate(SAMPLE);
      const bad = [...okSample(s1, cancelled, false).map(x => '1 s: ' + x), ...okSample(s6, cancelled, true).map(x => '6 s: ' + x)];
      if (during.recorders !== 1) bad.push(`${during.recorders} takes started`);
      const r = { win: 'decodes', how: 'double tap, then stop', during, s1, s6, pass: !bad.length, bad };
      out.cases.push(r);
      console.log(`${r.pass ? 'PASS' : 'FAIL'} double tap during the decodes: ${JSON.stringify(during)}${bad.length ? '\n     ' + bad.join('\n     ') : ''}`);
      console.log(`     1 s ${JSON.stringify(s1)}\n     6 s ${JSON.stringify(s6)}`);
    }
    { // a damaged take stored for another part (Soprano): Record names it (yc_take_damaged_tpl, en/fr/es/tr; any other
      // start failure, initAudio throwing, keeps yc_failed), the start is cleared (a second
      // Record runs again rather than returning), and once that take is deleted the next Record records normally
      // the expected text, written out (the spec's, RELEASE_L.md follow-ups), with Soprano's name in each language
      const DAMAGED = { en: "The Soprano take can't be played. Delete it and record it again.",
        fr: 'La prise Soprano est illisible. Supprimez-la et enregistrez-la à nouveau.',
        es: 'La toma de Soprano no se puede reproducir. Bórrala y grábala de nuevo.',
        tr: 'Soprano kaydı oynatılamıyor. Silip yeniden kaydedin.' };
      const failed = DAMAGED.en;
      const bad = [], steps = [];
      for (const [kind, b64] of [['decodeAudioData rejects', 'data:audio/wav;base64,' + Buffer.from('not audio at all, just bytes').toString('base64')],
                                 ['atob throws', 'data:audio/wav;base64,@@not*base64@@']]) {
        await reset({ decode: 0, start: 0, pc: 0 });
        await page.evaluate(b => { const all = ycAll(); all[currentSongId] = { Soprano: { ...window.__sopTake, base64: b } }; ycPersist(); yourChoir.buffers = {}; }, b64);
        for (const tap of [1, 2]) {
          await page.evaluate(() => ycSetStatus(''));
          await yc.act(page);
          await page.waitForFunction(f => (document.getElementById('ycStatus') || {}).textContent === f, failed, { timeout: 15000 }).catch(() => {});
          await C.sleep(500);
          const s = await page.evaluate(() => ({ status: document.getElementById('ycStatus').textContent, starting: !!yourChoir.starting,
            recording: !!yourChoir.recording, recorders: window.__recs.length }));
          steps.push({ kind, tap, ...s });
          if (s.status !== failed) bad.push(`${kind}, tap ${tap}: status "${s.status}"`);
          if (s.starting || s.recording) bad.push(`${kind}, tap ${tap}: still ${s.starting ? 'starting' : 'recording'}`);
          if (s.recorders) bad.push(`${kind}, tap ${tap}: ${s.recorders} recorder(s) started`);
        }
      }
      for (const lang of ['fr', 'es', 'tr']) { // the same damaged take in the other three languages
        await reset({ decode: 0, start: 0, pc: 0 });
        await page.evaluate(async l => { await setLanguage(l); const all = ycAll(); all[currentSongId] = { Soprano: { ...window.__sopTake, base64: 'data:audio/wav;base64,@@not*base64@@' } }; ycPersist(); yourChoir.buffers = {}; ycSetStatus(''); }, lang);
        await yc.act(page);
        await page.waitForFunction(f => (document.getElementById('ycStatus') || {}).textContent === f, DAMAGED[lang], { timeout: 15000 }).catch(() => {});
        const s = await page.evaluate(() => ({ status: document.getElementById('ycStatus').textContent, starting: !!yourChoir.starting, recorders: window.__recs.length }));
        steps.push({ kind: 'lang ' + lang, ...s });
        if (s.status !== DAMAGED[lang]) bad.push(`${lang}: status "${s.status}"`);
        if (s.starting || s.recorders) bad.push(`${lang}: ${s.starting ? 'still starting' : s.recorders + ' recorder(s)'}`);
      }
      await page.evaluate(() => setLanguage('en'));
      { // any other start failure keeps yc_failed: initAudio throws once, no takes of other parts
        await reset({ decode: 0, start: 0, pc: 0 });
        const generic = await page.evaluate(() => { const all = ycAll(); delete all[currentSongId]; ycPersist(); ycSetStatus('');
          const ia = window.initAudio; window.initAudio = async () => { window.initAudio = ia; throw new Error('probe: initAudio fails'); }; return t('yc_failed'); });
        await yc.act(page);
        await page.waitForFunction(f => (document.getElementById('ycStatus') || {}).textContent === f, generic, { timeout: 15000 }).catch(() => {});
        const s = await page.evaluate(() => ({ status: document.getElementById('ycStatus').textContent, starting: !!yourChoir.starting, recorders: window.__recs.length }));
        steps.push({ kind: 'initAudio throws', ...s });
        if (s.status !== generic) bad.push(`initAudio throws: status "${s.status}" (expected yc_failed)`);
        if (s.starting || s.recorders) bad.push(`initAudio throws: ${s.starting ? 'still starting' : s.recorders + ' recorder(s)'}`);
      }
      // delete the damaged take, then Record: a normal take, recorded to the end and saved
      await page.evaluate(() => { const all = ycAll(); delete all[currentSongId]; ycPersist(); ycSetStatus(''); renderYourChoir(); });
      await yc.act(page);
      const rec = await page.waitForFunction(() => yourChoir.recording && yourChoir.recording.recorder && yourChoir.recording.recorder.state === 'recording', null, { timeout: 15000 }).then(() => true, () => false);
      const mid = await page.evaluate(() => new Promise(r => setTimeout(() => r({ countIn: window.__countIn, osc: choirActiveOscillators.length, vlRun: !!vlRun }), 6000)));
      await page.waitForFunction(() => !yourChoir.recording, null, { timeout: 120000, polling: 500 }).catch(() => {});
      const after = await page.evaluate(() => { const tk = (ycAll()[currentSongId] || {}).Alto; return { saved: !!tk, dur: tk && tk.dur, status: document.getElementById('ycStatus').textContent }; });
      if (!rec) bad.push('after deleting it: no recorder recording');
      if (!(mid.countIn === 1 && mid.osc > 0 && mid.vlRun)) bad.push(`after deleting it, while recording: ${JSON.stringify(mid)}`);
      if (!after.saved || !(after.dur > 0)) bad.push(`after deleting it: take not saved ${JSON.stringify(after)}`);
      const r = { win: 'damaged take', how: 'Record, Record, delete it, Record', steps, mid, after, pass: !bad.length, bad };
      out.cases.push(r);
      console.log(`${r.pass ? 'PASS' : 'FAIL'} a damaged take: ${JSON.stringify(steps)}; after deleting it ${JSON.stringify({ rec, mid, after })}${bad.length ? '\n     ' + bad.join('\n     ') : ''}`);
    }
    // the window stopcheck's "starts again" step hits: Record, wait until busy, stopAllActiveSessions (no holds)
    for (let i = 0; i < 5; i++) {
      await reset({ decode: 0, start: 0, pc: 0 });
      await page.evaluate(() => { const all = ycAll(); delete all[currentSongId]; ycPersist(); }); // stopcheck's account has no other takes
      await yc.act(page);
      await page.waitForFunction(`(${yc.busy})()`, null, { timeout: 6000 }).catch(() => {});
      const at = await page.evaluate(() => { const r = yourChoir.recording;
        const s = { take: r ? 'recording' : yourChoir.starting ? 'starting' : null, recorder: r && r.recorder ? r.recorder.state : null, choir: !!choirIsPlaying,
          sinceTap: Math.round(performance.now() - window.__t0) };
        stopAllActiveSessions(); return s; });
      await C.sleep(700); const s1 = await page.evaluate(SAMPLE);
      const bad = okSample(s1, cancelled, false);
      const win = !at.take ? 'not started' : at.recorder === null ? 'after Record, before the recorder starts' : !at.choir ? 'playChoir\'s await' : 'recording';
      out.stopcheck.push({ at, win, s1, bad });
      console.log(`stopcheck's step ${i + 1}: ${win} ${JSON.stringify(at)}; 1 s after: ${bad.length ? bad.join('; ') : 'all off'}`);
    }
    { // a normal take: recorded to the end, saved, played back
      await reset({ decode: 0, start: 0, pc: 0 });
      const t0 = Date.now();
      await yc.act(page);
      await page.waitForFunction(() => yourChoir.recording && yourChoir.recording.recorder, null, { timeout: 15000 }).catch(() => {});
      const mid = await page.evaluate(() => new Promise(r => setTimeout(() => r({ countIn: window.__countIn, osc: choirActiveOscillators.length, vlRun: !!vlRun, feeds: window.__vlc }), 6000)));
      await page.waitForFunction(() => !yourChoir.recording, null, { timeout: 120000, polling: 500 }).catch(() => {});
      const saved = await page.evaluate(() => { const tk = (ycAll()[currentSongId] || {}).Alto; let st = null; try { st = !!(JSON.parse(localStorage.getItem(YC_STORE_KEY))[currentSongId] || {}).Alto; } catch (e) {}
        return { saved: !!tk, stored: st, dur: tk && tk.dur, peak: tk && tk.peak, lead: tk && +tk.lead.toFixed(3), status: document.getElementById('ycStatus').textContent }; });
      const ms = Date.now() - t0;
      await page.evaluate(() => document.getElementById('ycPlayBtn').click()); await C.sleep(2500);
      const play = await page.evaluate(() => ({ playing: !!yourChoir.playing, sources: yourChoir.sources.length, live: window.__live.size }));
      await page.evaluate(() => document.getElementById('ycStopBtn').click()); await C.sleep(500);
      const pass = mid.countIn === 1 && mid.osc > 0 && mid.vlRun && saved.saved && saved.stored && saved.dur > 0 && play.playing && play.sources >= 2;
      out.normal = { ms, mid, saved, play, pass };
      console.log(`${pass ? 'PASS' : 'FAIL'} a normal take (${(ms / 1000).toFixed(1)} s): while recording ${JSON.stringify(mid)}; after ${JSON.stringify(saved)}; playback ${JSON.stringify(play)}`);
    }
  } finally { await b.close(); await C.cleanup(); }
  const fails = out.cases.filter(c => !c.pass).length + (out.normal && out.normal.pass ? 0 : 1);
  console.log(`\nRESULT ${fails ? 'FAIL' : 'PASS'}: ${out.cases.filter(c => c.pass).length}/${out.cases.length} stop cases, normal take ${out.normal && out.normal.pass ? 'PASS' : 'FAIL'}`);
  console.log('JSON ' + JSON.stringify(out));
  process.exitCode = fails ? 1 : 0;
};
