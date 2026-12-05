// GUARD part c, before the rerun: the user's own voice at the Mac's mic, the target the phone is calibrated to. The user
// sits where they normally practise; nothing plays. Prompts on screen (dialogs); about 2 minutes:
//   room    3 s quiet
//   normal  a held note at normal volume, 5 s
//   soft    the same note softly, 5 s
//   short   8 short notes at normal volume, about one a second
// Recorded on the app's own stream (canceller on, as the app runs it) and a raw stream side by side (levels.js), each as
// the rms of 20 ms (part c's units). Reported per part and stream: the held parts' median (10th–90th), the short notes'
// onsets as the timing tools see them (over 0.02 and a 9 dB rise in 120 ms) and their peaks and rises. Then the user's
// rule (2026-12-05): normal held median on the app stream ≥ 0.09 → calibrate and run; under → stop and report.
// --fake: Chrome's fake mic (its own beeps), silent, no prompts: proves the plumbing only.
// The LOCAL stack (the page talks to it); no account. Usage: VOX_BACKEND=local NODE_OPTIONS=… node scripts/guard-verify/voicelevel.js --out <json> [--fake]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local') { console.error('local stack only'); process.exit(2); }
const fs = require('fs'), C = require('../design-verify/common'), LV = require('./levels');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const FAKE = process.argv.includes('--fake'), RULE = 0.09;
if (FAKE) process.env.GUARD_NO_DIALOG = '1';

(async () => {
  if (!FAKE) { for (let told = false; !LV.input().builtin; await C.sleep(3000)) if (!told) { LV.say(`WAITING: set the Mac's input to MacBook Pro Microphone (it is ${LV.input().name})`); told = true; } }
  const b = await C.chromium.launch({ headless: FAKE, args: ['--use-fake-ui-for-media-stream', ...(FAKE ? ['--use-fake-device-for-media-stream'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  let res;
  try {
    const P = await LV.open(b, C.buildDir(arg('--ref') || 'scratch/guard'));
    console.log(`streams: the app's ${JSON.stringify(P.info.appSettings)}, the raw one all off; ${P.info.sr} Hz`);
    const part = async (name, prompt, secs, readyMsg) => {
      if (readyMsg) { LV.say(readyMsg, 8); await C.sleep(5000); }
      LV.say(prompt, secs + 3); await C.sleep(400); await P.mark(name + ':a'); await C.sleep(secs * 1000); await P.mark(name + ':z');
    };
    await part('room', 'Stay quiet for 3 seconds (measuring the room).', 3, 'Voice measurement: sit where you normally practise. First, quiet for 3 s.');
    await part('normal', 'SING NOW: one comfortable note at your NORMAL practice volume, held until this box closes (5 s).', 5.5, 'Next: one comfortable note, normal volume, held 5 s. Get ready (start when the box says SING NOW).');
    await part('soft', 'SING NOW: the same note SOFTLY, held until this box closes (5 s).', 5.5, 'Rest a moment. Next: the same note, softly, 5 s. Get ready.');
    await part('short', 'SING NOW: 8 short notes at normal volume, about one a second ("ta ta ta…"), until this box closes.', 11, 'Rest a moment. Next: 8 short notes at normal volume, about one a second. Get ready.');
    LV.say('Done, thank you. You can stop.', 5);
    const d = await P.stop(); await P.ctx.close();
    const cut = (stream, n) => LV.slice(d[stream], d.marks[n + ':a'], d.marks[n + ':z']);
    res = { at: new Date().toISOString(), fake: FAKE, settings: P.info.appSettings, rule: RULE, streams: {} };
    for (const s of ['app', 'raw']) {
      const room = LV.q(cut(s, 'room'), 0.5) || 0;
      res.streams[s] = { room: LV.r4(room), normal: LV.held(cut(s, 'normal'), room), soft: LV.held(cut(s, 'soft'), room), short: LV.onsets(cut(s, 'short'), room) };
    }
  } finally { LV.closeDialog(); await b.close(); C.cleanup(); }
  const A = res.streams.app, R = res.streams.raw;
  res.target = { normal: A.normal.median, soft: A.soft.median, softRatio: A.normal.median && A.soft.median ? +(A.soft.median / A.normal.median).toFixed(3) : null };
  res.verdict = A.normal.median === null ? 'NO VOICE HEARD' : A.normal.median >= RULE ? 'GO (≥ 0.09)' : 'STOP (< 0.09)';
  if (arg('--out')) fs.writeFileSync(arg('--out'), JSON.stringify(res, null, 1));
  const row = (n, s) => `${n.padEnd(7)} app ${JSON.stringify(A[s] && A[s].median !== undefined ? A[s] : A[s])}\n${''.padEnd(7)} raw ${JSON.stringify(R[s])}`;
  console.log(`\n== the voice at the Mac's mic (rms of 20 ms; part c's beep read ~0.03, the phone's voice ~0.003)`);
  console.log(`room    app ${A.room}  raw ${R.room}`);
  console.log(row('normal', 'normal')); console.log(row('soft', 'soft'));
  for (const [k, S] of [['app', A], ['raw', R]]) console.log(`short   ${k} onsets ${S.short.found} of 8, the timing tools' (over 0.02, 9 dB) ${S.short.overTools}, peak median ${S.short.peakMedian}, rise median ${S.short.riseMedianDb} dB`);
  console.log(`\nTARGET normal ${res.target.normal}, soft ${res.target.soft} (soft/normal ${res.target.softRatio}) · RULE: ${res.verdict}`);
})().catch(e => { console.error(e); process.exit(2); });
