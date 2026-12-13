// Release O's rigs, silent (headless, nothing reaches the speakers).
// SINGER([Do, Di, roomGain]): devicemic.js's in-context device (the app's own AudioContext: no MediaStream hop, so the
//   singer lands exactly where it's scheduled on the audio clock), with output delay Do, input delay Di, the app's output
//   reaching the mic at roomGain (0: none), a −60 dBFS noise floor, and a stand-in singer (window.__sing):
//   __sing.legato([{midi, on, off}])       one voice-like tone, its pitch stepped at each note's start (a run)
//   __sing.syllables([{on, dur, midi}])    per syllable a 15 ms noise consonant, then a voiced tone (a rapper)
//   times in the app's audio-clock seconds; the singer's level 0.3 (harmonics 1 : 0.5 : 0.3 : 0.2).
// LOOP({D, gain}): bleed.js's loop rig as it is (the page's output into its mic through a second context, D ms late, at
//   gain, over a −60 dBFS noise floor): the rig of part b's gains 0.125 and 0.58. Nobody sings.
const SINGER = ([Do, Di, roomGain = 0]) => {
  const AC = window.AudioContext, conn = AudioNode.prototype.connect;
  let app = null; const dev = window.__dev = { Do, Di, roomGain };
  const build = ctx => {
    const tap = ctx.createGain(), dOut = ctx.createDelay(2), room = ctx.createGain(), air = ctx.createGain(), dIn = ctx.createDelay(2), mic = ctx.createGain();
    dOut.delayTime.value = Do / 1000; dIn.delayTime.value = Di / 1000; room.gain.value = roomGain;
    conn.call(tap, dOut); conn.call(dOut, room); conn.call(room, air); conn.call(air, dIn); conn.call(dIn, mic);
    const n = ctx.sampleRate * 2, nb = ctx.createBuffer(1, n, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.001 * Math.sqrt(3);
    const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; conn.call(ns, air); ns.start();
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.5, 0.3, 0.2])));
    env.gain.value = 0; conn.call(osc, env); conn.call(env, air); osc.start();
    // the consonants: white noise through a 2–8 kHz band, its own envelope
    const wn = ctx.createBuffer(1, n, ctx.sampleRate), w = wn.getChannelData(0); for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    const cs = ctx.createBufferSource(); cs.buffer = wn; cs.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2000; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 8000;
    const cenv = ctx.createGain(); cenv.gain.value = 0; conn.call(cs, hp); conn.call(hp, lp); conn.call(lp, cenv); conn.call(cenv, air); cs.start();
    dev.tap = tap;
    Object.defineProperty(ctx, 'outputLatency', { get: () => Do / 1000 });
    Object.defineProperty(ctx, 'baseLatency', { get: () => 0 });
    ctx.createMediaStreamSource = () => { const g = ctx.createGain(); conn.call(mic, g); return g; };
    const A = 0.3, hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const reset = () => { const now = ctx.currentTime + 0.003; for (const p of [env.gain, cenv.gain, osc.frequency]) p.cancelScheduledValues(0); env.gain.setValueAtTime(0, now); cenv.gain.setValueAtTime(0, now); return now; };
    window.__sing = {
      ctx, stop: reset,
      legato(notes) {
        const now = reset(); if (!notes.length) return [];
        const on0 = Math.max(now, notes[0].on), end = notes[notes.length - 1].off;
        osc.frequency.setValueAtTime(hz(notes[0].midi), Math.max(now, on0 - 0.004));
        env.gain.setValueAtTime(0, on0); env.gain.linearRampToValueAtTime(A, on0 + 0.03); env.gain.setValueAtTime(A, end); env.gain.linearRampToValueAtTime(0, end + 0.05);
        return notes.map(nt => { const on = Math.max(now, nt.on); osc.frequency.setValueAtTime(hz(nt.midi), on); return on; });
      },
      syllables(list) {
        const now = reset();
        return list.map(s => {
          const on = Math.max(now, s.on), v = on + 0.015, off = on + s.dur;
          cenv.gain.setValueAtTime(0, on); cenv.gain.linearRampToValueAtTime(0.25, on + 0.003); cenv.gain.linearRampToValueAtTime(0, v);
          osc.frequency.setValueAtTime(hz(s.midi || 52), Math.max(now, on - 0.002));
          env.gain.setValueAtTime(0, v); env.gain.linearRampToValueAtTime(A, v + 0.015); env.gain.setValueAtTime(A, off - 0.03); env.gain.linearRampToValueAtTime(0, off);
          return on;
        });
      },
    };
  };
  window.AudioContext = function (...a) { const ctx = new AC(...a); if (!app) { app = ctx; build(ctx); } return ctx; };
  window.AudioContext.prototype = AC.prototype; window.webkitAudioContext = window.AudioContext;
  // the room's tap: every node the app connects to its destination, not a silent sink (a gain of 0: the ticker's)
  AudioNode.prototype.connect = function (dst, ...r) {
    const out = conn.call(this, dst, ...r);
    if (app && dev.tap && this.context === app && dst === app.destination && !(this instanceof GainNode && this.gain.value === 0)) conn.call(this, dev.tap);
    return out;
  };
  let silent = null;
  navigator.mediaDevices.getUserMedia = async () => {
    if (!silent) { const c = new AC(); silent = c.createMediaStreamDestination(); if (c.state !== 'running') await c.resume(); }
    return new MediaStream(silent.stream.getAudioTracks().map(t => t.clone()));
  };
  const gs = MediaStreamTrack.prototype.getSettings;
  MediaStreamTrack.prototype.getSettings = function () { return { ...gs.call(this), latency: Di / 1000 }; };
};

const LOOP = ({ D, gain }) => {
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
    dl.delayTime.value = D / 1000; g.gain.value = gain; conn.call(src, dl); conn.call(dl, g); conn.call(g, dest);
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
module.exports = { SINGER, LOOP };
