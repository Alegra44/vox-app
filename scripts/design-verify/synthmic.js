// Phase 4b (PHASE4B.md §1a): a synthetic mic, for the stimuli that must follow the app's own clock: Rhythm's sung onsets
// on its beats (and the same 60 ms late), and Emotion Mode's second take 6 dB louder. getUserMedia answers with a
// MediaStream from an AudioContext of the page's own, playing a stimulus file (looped) through a gain the check drives;
// everything after getUserMedia (micGraph, the analysers, the scoring) is the app's own path, on master and the branch alike.
// Usage: openPage(b, { prepare: ctx => synth.attach(ctx, file, { level }) }) in a browser from synth.launch(); in the page:
//   __synth.level(g)            the gain from now on (1 = the file as it is)
//   __synth.pulses(times, ms)   an onset at each performance.now() time: the gain up for ms, silent between
//   __synth.melody(t0, semis, stepMs)  (phase 6) the file moved by semis[i] semitones (playback rate) from t0 + i × stepMs
//                                (performance.now() times): the steady A4 sung as a line, each note on its step
//   __synth.sing(notes)         (release B) notes [{semis, on, off, gain}]: each its own onset, held, released
const fs = require('fs');
const C = require('./common');

const launch = () => C.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream'] });

// Score stability survey (SURVEY_STABILITY.md): with sync, the take restarts from its first sample when the harness marks
// a tool's start (window.__t0 = …, as tools*.js's clickId does), offset ms later; pulses/melody/sing are moved by the
// same offset (the whole take starts offset ms later). Without sync, as before.
const INIT = ({ level: level0, sync, offset }) => {
  const md = navigator.mediaDevices; if (!md) return;
  let S = null, opening = null, level = level0; const OFF = (offset || 0);
  const make = async () => {
    const ac = new AudioContext({ sampleRate: 48000 });
    const buf = await ac.decodeAudioData(await (await fetch('/__stim.wav')).arrayBuffer());
    const src = ac.createBufferSource(), g = ac.createGain(), dest = ac.createMediaStreamDestination();
    src.buffer = buf; src.loop = true; g.gain.value = level;
    src.connect(g).connect(dest); src.start();
    if (ac.state !== 'running') await ac.resume();
    return (S = { ac, g, dest, src, buf });
  };
  const restart = () => { if (!S) return; const { ac, g, buf } = S; try { S.src.stop(); S.src.disconnect(); } catch (e) {}
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(g); src.start(ac.currentTime + OFF / 1000); S.src = src;
    window.__stabRestartAt = performance.now() + OFF; };
  if (sync) { let t0v; Object.defineProperty(window, '__t0', { configurable: true, get: () => t0v, set: v => { t0v = v; restart(); } }); }
  window.__synth = {
    level: v => { level = v; if (S) { S.g.gain.cancelScheduledValues(S.ac.currentTime); S.g.gain.setValueAtTime(v, S.ac.currentTime); } },
    pulses: (times, ms = 150) => {
      times = times.map(x => x + OFF);
      const { ac, g } = S, now = performance.now(), base = ac.currentTime;
      g.gain.cancelScheduledValues(base); g.gain.setValueAtTime(0, base);
      for (const ts of times) {
        const at = base + (ts - now) / 1000; if (at <= base) continue;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.005);
        g.gain.setValueAtTime(1, at + ms / 1000); g.gain.linearRampToValueAtTime(0, at + ms / 1000 + 0.02);
      }
    },
  };
  window.__synth.melody = (t0, semis, stepMs) => {
    t0 += OFF;
    const { ac, src } = S, now = performance.now(), base = ac.currentTime, r = src.playbackRate;
    r.cancelScheduledValues(base);
    semis.forEach((s, i) => r.setValueAtTime(Math.pow(2, s / 12), Math.max(base, base + (t0 + i * stepMs - now) / 1000)));
  };
  // (release B) notes [{semis, on, off, gain}] in performance.now() ms: each rises over 40 ms to its gain, holds, falls over 60 ms
  window.__synth.sing = notes => {
    notes = notes.map(n => ({ ...n, on: n.on + OFF, off: n.off + OFF }));
    const { ac, g, src } = S, now = performance.now(), base = ac.currentTime, at = ms => base + (ms - now) / 1000, r = src.playbackRate;
    g.gain.cancelScheduledValues(base); g.gain.setValueAtTime(0, base); r.cancelScheduledValues(base);
    for (const n of notes) {
      const on = Math.max(base, at(n.on)), off = at(n.off), gain = n.gain === undefined ? 1 : n.gain;
      r.setValueAtTime(Math.pow(2, n.semis / 12), Math.max(base, on - 0.004));
      g.gain.setValueAtTime(0, on); g.gain.linearRampToValueAtTime(gain, on + 0.04);
      g.gain.setValueAtTime(gain, off); g.gain.linearRampToValueAtTime(0, off + 0.06);
    }
  };
  md.getUserMedia = async () => {
    if (!S) { if (!opening) opening = make(); await opening; }
    return new MediaStream(S.dest.stream.getAudioTracks().map(t => t.clone()));
  };
};

// Serves `file` at /__stim.wav (registered after openPage's own route, so it wins) and installs the mic.
async function attach(ctx, file, { level = 1, sync = !!process.env.STAB_SYNC, offset = +(process.env.STAB_OFFSET_MS || 0) } = {}) {
  const body = fs.readFileSync(file);
  await ctx.route('**/__stim.wav', r => r.fulfill({ status: 200, contentType: 'audio/wav', body }));
  await ctx.addInitScript(INIT, { level, sync, offset });
}

module.exports = { launch, attach };
