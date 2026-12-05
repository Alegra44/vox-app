// GUARD part c: the phone calibrated to the user's voice. The phone plays calib.m4a (3 s quiet, a held A4 for 20 s at the
// step files' voice scale; phonetrack.py --calib); this listens on the app's own stream (levels.js, part c's units: the
// rms of 20 ms), takes the median of the held note's middle 15 s and compares it with the target (the user's normal held
// note, voicelevel.js). Within ±20 % (±1.6 dB): CALIBRATED. Otherwise the distance that would reach it (the level goes
// as 1/distance: new = now × measured / target), or, when that's under 5 cm or over 100 cm, the file gain instead
// (GAIN = target / measured at this distance; attenuation only: over 1 means the phone can't get there at this volume).
// --synth <wav> [--synth-level x]: silent, the file fed in as the mic (looped), to check the verdicts. The Mac plays nothing. Usage: VOX_BACKEND=local NODE_OPTIONS=… node scripts/guard-verify/calib.js --target <voicelevel.json> [--cm 30] [--out <json>] [--fake]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local') { console.error('local stack only'); process.exit(2); }
const fs = require('fs'), C = require('../design-verify/common'), LV = require('./levels');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SYNW = arg('--synth'), FAKE = process.argv.includes('--fake') || !!SYNW, CM = +(arg('--cm') || 30), TOL = 0.2;
if (FAKE) process.env.GUARD_NO_DIALOG = '1';
const WANT = arg('--level') ? +arg('--level') : JSON.parse(fs.readFileSync(arg('--target'), 'utf8')).target.normal;
const SYN = require('../design-verify/synthmic');

(async () => {
  if (!FAKE) { for (let told = false; !LV.input().builtin; await C.sleep(3000)) if (!told) { LV.say(`WAITING: set the Mac's input to MacBook Pro Microphone (it is ${LV.input().name})`); told = true; } }
  const b = SYNW ? await SYN.launch() : await C.chromium.launch({ headless: FAKE, args: ['--use-fake-ui-for-media-stream', ...(FAKE ? ['--use-fake-device-for-media-stream'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  let res;
  try {
    const P = await LV.open(b, C.buildDir(arg('--ref') || 'scratch/guard'), SYNW ? c => SYN.attach(c, SYNW, { level: +(arg('--synth-level') || 1) }) : null);
    LV.say('Calibration: quiet for 2 seconds…', 4); await P.mark('room:a'); await C.sleep(2000); await P.mark('room:z');
    LV.say(`Play calib.m4a on the phone now (the phone ${CM} cm from the Mac). Stay quiet.`, 40);
    await P.mark('play:a'); await C.sleep(FAKE && !SYNW ? 8000 : 27000); await P.mark('play:z');
    LV.closeDialog();
    const d = await P.stop(); await P.ctx.close();
    const room = LV.q(LV.slice(d.app, d.marks['room:a'], d.marks['room:z']), 0.5) || 0;
    const play = LV.slice(d.app, d.marks['play:a'], d.marks['play:z']), thr = Math.max(0.002, 4 * room);
    const first = play.findIndex((r, i) => play.slice(i, i + 50).filter(x => x > thr).length >= 45); // 1 s mostly voiced: the note has started
    const mid = first < 0 ? [] : play.slice(first + 100, first + 850).filter(x => x > thr); // its middle 15 s
    const got = LV.q(mid, 0.5), ratio = got ? got / WANT : null;
    res = { at: new Date().toISOString(), cm: CM, target: WANT, room: LV.r4(room), measured: LV.r4(got), voicedSecs: +(mid.length * 0.02).toFixed(1), ratio: ratio && +ratio.toFixed(3) };
    if (!got || mid.length < 500) res.verdict = 'NO NOTE HEARD (was calib.m4a playing? the phone\'s volume up?)';
    else if (Math.abs(ratio - 1) <= TOL) res.verdict = 'CALIBRATED';
    else {
      const cm = CM * ratio; // level ∝ 1/distance
      if (cm >= 5 && cm <= 100) res.verdict = `MOVE the phone to ${Math.round(cm)} cm (now ${CM} cm; ${ratio > 1 ? 'too loud' : 'too quiet'} ×${ratio.toFixed(2)}), then check again`;
      else { const gain = 1 / ratio; res.gain = +gain.toFixed(3);
        res.verdict = gain <= 1 ? `keep ${CM} cm and REBUILD the files with GAIN=${gain.toFixed(3)} (too loud ×${ratio.toFixed(2)})` : `TOO QUIET even close: the phone can't reach the target (×${ratio.toFixed(2)} at ${CM} cm); phone volume all the way up?`; }
    }
  } finally { LV.closeDialog(); await b.close(); C.cleanup(); }
  if (arg('--out')) fs.writeFileSync(arg('--out'), JSON.stringify(res, null, 1));
  console.log(`\n== calibration: the phone's held note at the Mac's mic (app stream, rms of 20 ms)\n${JSON.stringify(res)}\n${res.verdict}`);
  process.exit(res.verdict === 'CALIBRATED' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
