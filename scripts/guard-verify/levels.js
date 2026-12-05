// GUARD part c: levels at the Mac's mic, in the units of part c's figures (the rms of 20 ms of samples, as guardvoice.js's
// beep listener reads it: the beep at ~0.03 on the real run, 0.49 fed in). Two streams side by side in one page of the
// scratch build: the app's own (micGraph's raw path: the app's constraints, echo canceller on) and a raw one (canceller,
// noise suppression and auto gain all off). Shared by voicelevel.js and calib.js.
const C = require('../design-verify/common');
const { execFileSync, spawn } = require('child_process');

// the prompt on the Mac's screen (a dialog that closes itself) and in the log
let dialog = null;
function say(msg, secs = 30) {
  console.log(`${new Date().toISOString().slice(11, 19)} ${msg}`);
  if (process.env.GUARD_NO_DIALOG) return;
  try { if (dialog) dialog.kill(); } catch (e) {}
  dialog = spawn('osascript', ['-e', `display dialog ${JSON.stringify(msg)} with title "VoxCoach guard" buttons {"OK"} default button 1 giving up after ${secs}`], { stdio: 'ignore', detached: true });
  dialog.unref();
}
function closeDialog() { try { if (dialog) dialog.kill(); } catch (e) {} }

// the Mac's default input (system_profiler): must be the built-in microphone
function input() {
  const t = execFileSync('system_profiler', ['SPAudioDataType']).toString();
  for (const blk of t.split(/\n(?=\s{8}\S[^\n]*:\n)/)) {
    const name = (blk.match(/^\s*([^\n]+):/) || [])[1];
    if (/Default Input Device: Yes/.test(blk)) return { name, builtin: /Transport: Built-in/.test(blk) && /Microphone/i.test(name) };
  }
  return { name: 'none', builtin: false };
}

// in the page: both streams into a worklet each that posts one rms per 20 ms with its first frame
const START = async () => {
  await initAudio(); const g = await micGraph(), sr = audioCtx.sampleRate, N = Math.round(sr * 0.02);
  const src = `class L extends AudioWorkletProcessor{constructor(){super();this.s=0;this.n=0;this.f=null;}process(i){const c=i[0]&&i[0][0];if(!c)return true;for(let k=0;k<c.length;k++){if(this.f===null)this.f=currentFrame+k;this.s+=c[k]*c[k];if(++this.n===${N}){this.port.postMessage([this.f,Math.sqrt(this.s/this.n)]);this.s=0;this.n=0;this.f=null;}}return true;}}registerProcessor('gv-level',L);`;
  await audioCtx.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));
  const raw = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const L = window.__lv = { sr, app: [], raw: [], marks: {}, nodes: [], stream: raw };
  for (const [key, node] of [['app', g.raw], ['raw', audioCtx.createMediaStreamSource(raw)]]) {
    const w = new AudioWorkletNode(audioCtx, 'gv-level'), sink = audioCtx.createGain(); sink.gain.value = 0;
    w.port.onmessage = e => L[key].push(e.data); node.connect(w); w.connect(sink).connect(audioCtx.destination); L.nodes.push(w, sink);
  }
  return { sr, appSettings: micG.stream && micG.stream.getAudioTracks()[0].getSettings ? (({ echoCancellation, noiseSuppression, autoGainControl }) => ({ echoCancellation, noiseSuppression, autoGainControl }))(micG.stream.getAudioTracks()[0].getSettings()) : null };
};
const MARK = name => { window.__lv.marks[name] = Math.round(audioCtx.currentTime * window.__lv.sr); };
const STOP = () => { const L = window.__lv; L.nodes.forEach(n => n.disconnect()); L.stream.getTracks().forEach(t => t.stop()); return { sr: L.sr, app: L.app, raw: L.raw, marks: L.marks }; };

async function open(b, dir, prepare) {
  const { ctx, page } = await C.openPage(b, { dir, ...(prepare ? { prepare } : {}) });
  await C.clearOverlays(page);
  const info = await page.evaluate(START);
  return { ctx, page, info, mark: n => page.evaluate(MARK, n), stop: () => page.evaluate(STOP) };
}

// the frames between two marks: [frame, rms][] → rms[]
const slice = (frames, a, z) => frames.filter(([f]) => f >= a && f < z).map(([, r]) => r);
const q = (xs, p) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const r4 = x => x === null ? null : +x.toFixed(4);
// a held part: the voiced frames (over 4× the room's median and 0.002), their median, 10th and 90th percentiles
function held(rms, room) {
  const thr = Math.max(0.002, 4 * room), v = rms.filter(r => r > thr);
  return { voicedSecs: +(v.length * 0.02).toFixed(1), median: r4(q(v, 0.5)), p10: r4(q(v, 0.1)), p90: r4(q(v, 0.9)) };
}
// short notes, the way the timing tools see an onset (ONSET_RMS_THRESHOLD 0.02, ONSET_RISE_DB 9 within ONSET_LOOKBACK_MS
// 120, ONSET_GAP_MS 150 apart): per rise, its peak (the most in the next 200 ms) and its rise in dB; counted twice, with
// the tools' 0.02 and with only the rise (over 4× the room), so a note sung but too quiet still shows
function onsets(rms, room) {
  const out = []; let last = -1e9;
  for (let i = 6; i < rms.length; i++) {
    const lo = Math.max(1e-6, Math.min(...rms.slice(i - 6, i))), db = 20 * Math.log10(rms[i] / lo);
    if (i - last >= 8 && db >= 9 && rms[i] > Math.max(0.002, 4 * room)) {
      const peak = Math.max(...rms.slice(i, i + 10));
      const toolsSees = [0, 1, 2, 3].some(k => { const j = i + k; if (j >= rms.length || !(rms[j] > 0.02)) return false;
        const m = Math.max(1e-6, Math.min(...rms.slice(j - 6, j))); return 20 * Math.log10(rms[j] / m) >= 9; });
      out.push({ at: +(i * 0.02).toFixed(2), peak: r4(peak), riseDb: +(20 * Math.log10(peak / lo)).toFixed(1), tools: toolsSees });
      last = i;
    }
  }
  return { found: out.length, overTools: out.filter(o => o.tools).length, peakMedian: r4(q(out.map(o => o.peak), 0.5)), riseMedianDb: q(out.map(o => o.riseDb), 0.5), notes: out };
}

module.exports = { say, closeDialog, input, open, slice, held, onsets, q, r4 };
