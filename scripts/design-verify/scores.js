// Phase 4a guard (PHASE4A.md §1a): the display changes, the scoring doesn't. Every singing tool changed in 4a (tools.js:
// Interval Match, Scale Run, Custom Challenge, Ear → Voice → Ear, Sing It 5 Ways, Hear Your Mistake's sing-back, Range
// Finder, Breath Trainer) on master and on the branch, in the same run, with the fake mic singing the steady A4 and the
// same note 40 cents sharp (stage.js), 3 runs per side, sides alternating. Signed in (one throwaway account, deleted at
// exit), local builds, production backend.
// Every number a result is made of, compared: each captureAccuracyForTarget result (score, attack, landing, cents,
// confidence %, heard), the tool's own numbers (its big score, the steps heard), Range Finder's captured notes and voice
// type, Breath's overall, seconds held and consistency.
// Gate: per number, the median of the runs on the branch is within ±2 of master's (text values equal).
// Phase 4b (PHASE4B.md §1a): the seven take tools with their own displays (tools4b.js: One Take, Mirror, Rhythm, Register
// Drills, Vibrato, Voice Quality, Emotion Mode), every number of each result from the tool's own state and its display
// (tools4b.js nums: scores, sub-scores, rate, depth, consistency, HNR, brightness, per-note and per-beat values, the
// comparisons). Each with the steady and sharp notes, and its own stimuli besides: Rhythm "onbeat" (a short sung onset
// of the steady note on each scored beat, synthmic.js) and "late60" (the same, 60 ms late); Vibrato and Voice Quality
// "vibrato" (a 5.5 Hz ±40 ct vibrato tone on A4, vq-verify/gen.py); Emotion Mode "louder" (its second take 6 dB louder,
// synthmic.js). One Take runs on a fresh test account each run (one take a day). Run them with --tools onetake,mirror,…;
// with no --stims, each tool runs with every stimulus it lists.
// 4b.1 (the user's decision 1): Rhythm is gated on its average only (average, result: average): the branch's median within
// the range master shows when run against itself (the A/A run, both sides master: RHYTHM_AA, or --aa <scores json> to
// take it from another A/A run). Its per-beat values are reported, not gated (they move by one frame, 16.7 ms, between
// runs whatever the build). Without an A/A range for a stimulus (steady, sharp: no beat caught) the ±2 gate stays.
// 4b.2 (the user's review of 4b.1): the values that move by more than ±2 between master's own runs (Mirror's per-note
// values, Voice Quality's centroid, every Emotion Mode value with the louder stimulus, Register Drills' per-note values:
// SPREAD) are gated by master's own range instead, where a master run is more than ±2 from master's median: the
// branch's median within master's min–max. Where master's runs agree within ±2 the ±2 gate stays.
// Phase 6 (PHASE6.md §1a): the four scored Songs-tab tools (tools6.js: Performance Director, Stay in Key, Karaoke Coach,
// Emotional Singing), each run through the song once, every number of its result (per-note pitch and timing, the
// averages, Technique and Dynamics, % in key, Expression, the coach line chosen, Karaoke's song best and Song Mission
// rows, the skill score recorded) from its own state and its display. With the steady A4 and "lead" (synthmic.js: the
// steady note moved onto the Lead line, each note on its chord from the tool's own start). Gated ±2, or by master's own
// range wherever master's runs spread wider than that (SPREAD: Dynamics and Expression move with the onset and the room).
// Run them with --tools pd,staykey,karaoke,emotion.
// Release N step 0 (SURVEY_STABILITY.md): the 4b take tools on a file stimulus (steady, sharp, vibrato) hear the synced
// take by default: the synthetic mic (synthmic.js) plays the file and restarts it from its first sample when each tool
// starts (window.__t0, set by tools4b.js as it presses Start), so every run hears the same stretch (the fake mic played the
// file on from the page's open, a different stretch each run). Register Drills and Voice Quality don't take the synthetic
// mic's restarted take (the survey: every note not heard, ok 0): they stay on the fake mic, on a page of their own. The
// synthetic stimuli (onbeat, late60, louder, lead) were already synced; the 4a and phase 6 tools are as before.
// --no-sync: every take as before.
// --alternate: master, branch, master, branch… (by default the sides swap order each run: m b, b m, m b…).
// Usage: node scripts/design-verify/scores.js [--base master] [--runs 3] [--tools interval,scale,…] [--stims steady,sharp]
//   [--branch-url https://…]: the branch side is that site (production after a deploy) instead of the working copy
//   [--branch-ref <git ref>]: the branch side is that ref's build (--branch-ref master: an A/A run, the noise floor)
//   [--resume <json>]   (keeps the runs already in that file)
const path = require('path'), fs = require('fs');
const C = require('./common'), S = require('./stage'), T = require('./tools'), T4 = require('./tools4b'), T6 = require('./tools6'), SYN = require('./synthmic');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const BASE = arg('--base') || 'master', RUNS = +(arg('--runs') || 3);
const ONLY = arg('--tools') ? arg('--tools').split(',') : null;
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const OUT = path.join(__dirname, 'logs', `scores-${stamp}`); fs.mkdirSync(path.dirname(OUT), { recursive: true });
const logf = fs.createWriteStream(OUT + '.log'); const log = (...a) => { const s = a.join(' '); console.log(s); logf.write(s + '\n'); };
const TOOLS = [...T.SUNG, ...T4.TAKE, ...T6.SCORED].filter(t => ONLY ? ONLY.includes(t.key) : !t.stims); // the 4a tools unless --tools names others
const toolStims = t => t.stims || ['steady', 'sharp'];
const STIMS = arg('--stims') ? arg('--stims').split(',') : [...new Set(TOOLS.flatMap(toolStims))];
const toolsFor = stim => TOOLS.filter(t => toolStims(t).includes(stim));
// the stimuli beyond stage.js's files: the vibrato tone (a file), and the synthetic mic's (synthmic.js)
const VIB_FILE = path.join(require('../testdata').TESTDATA, 'design-vib55.wav');
function ensureVib() {
  if (fs.existsSync(VIB_FILE)) return;
  require('child_process').execFileSync('python3', [path.join(C.ROOT, 'scripts/vq-verify/gen.py'), VIB_FILE,
    JSON.stringify({ f0: 440, harmonics: [1, 0.5, 0.33, 0.25], vibRate: 5.5, vibCents: 40, seconds: 40, seed: 3 })], { encoding: 'utf8' });
}
const SYNTH = { onbeat: { level: 0, late: 0 }, late60: { level: 0, late: 60 }, louder: { level: 1 }, lead: { level: 1, melody: true } };
const stimFile = stim => stim === 'vibrato' ? VIB_FILE : S.STIM[stim];
const TOL = 2;
// Rhythm's average on master's own build, min–max of the ten runs of the A/A. Rebaselined in release D4 (a browser per
// run, the canceller off: scores-2026-11-17T21-15-24, 5 runs a side: onbeat master 90/91/91/91/91, branch 91 ×5; late60
// master 55/55/55/54/52, branch 52/55/56/54/56). Before D4: [82, 87] and [44, 52] (scores-2026-10-26T15-24-34).
let RHYTHM_AA = { onbeat: [90, 91], late60: [52, 56] };
const RHYTHM_GATED = ['average', 'result: average'], RHYTHM_REPORTED = /^beat \d/;
// tool → stimulus → the value names gated by master's own range when it is wider than ±2 (4b.2); since PHASE8.md: by
// master's range or ±1% of master's median, whichever is wider. A value newly found to be noisier than ±2 is added here.
const SPREAD = { mirror: { '*': /^note \d/ }, voicequality: { '*': /^centroid Hz$/ }, emotionmode: { louder: /./ }, registerdrills: { '*': /^note \d/ },
  pd: { '*': /./ }, staykey: { '*': /./ }, karaoke: { '*': /./ }, emotion: { '*': /./ } }; // phase 6: master's own range where it spreads wider than ±2
// tool → stimulus → value name → the branch's expected range, in place of the ±2 against master (an intended change).
// Release E: the vibrato gate became a blend, so Emotion Mode on the steady stimulus (S1) reads 76–79 wherever its take
// starts (was 77 or 87); take 2 reads 77–78, so the take 2 − take 1 rows sit in −2..+2 (RELEASE_E.md).
const EXPECTED = { emotionmode: { steady: { 'take 1 stability': [76, 79], 'pitch stability points': [-2, 2], 'result: row 3': [-2, 2] } } };
const expectedOf = (key, stim, n) => EXPECTED[key]?.[stim]?.[n] || null;
const spreadOf = (key, stim, n) => { const t = SPREAD[key]; const re = t && (t[stim] || t['*']); return !!re && re.test(n); };
const ALTERNATE = process.argv.includes('--alternate');
const SYNC = !process.argv.includes('--no-sync'), NO_SYNC_TOOLS = ['registerdrills', 'voicequality'];
const synced = (tool, stim) => SYNC && !SYNTH[stim] && T4.TAKE.includes(tool) && !NO_SYNC_TOOLS.includes(tool.key);

// a take's numbers, flattened to name → value
function flatten(tool, r) {
  const o = {}, num = s => { const m = String(s ?? '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : null; };
  r.caps.forEach((c, i) => {
    const p = r.caps.length > 1 ? `take${i + 1}.` : '';
    o[p + 'score'] = c.accuracy; o[p + 'heard'] = c.heard ? 1 : 0; o[p + 'confidence%'] = c.conf;
    if (c.attack !== null) o[p + 'attack'] = c.attack;
    if (c.landing !== null) o[p + 'landing'] = c.landing;
    if (c.cents !== null) o[p + 'cents'] = c.cents;
    if (c.noVoice) o[p + 'noVoice'] = 1;
  });
  if (r.caps.length > 1) o['steps heard'] = r.caps.filter(c => c.heard).length;
  const d = r.display || {};
  if ('big' in d) o['result: big number'] = num(d.big);
  if (tool.key === 'eve') { o['result: step 2'] = num(d.first); o['result: step 5'] = num(d.second); }
  if (tool.key === 'five' || tool.key === 'custom') (d.rows || '').split(',').forEach((v, i) => { o[`result: row ${i + 1}`] = num(v); });
  if (tool.key === 'interval') { o['result: attack'] = num(d.attack); o['result: landing'] = num(d.landing); }
  if (r.range) { o['range: low midi'] = r.range.low; o['range: high midi'] = r.range.high; o['range: voice type'] = r.range.type; o['range: semitones'] = r.range.high - r.range.low; }
  if (r.breath) { o['breath: overall'] = r.breath.overall; o['breath: seconds'] = r.breath.duration; o['breath: consistency'] = r.breath.consistency; }
  return o;
}

// Release D4 (Survey D d): the mic's echo canceller off in every score run, master and branch alike. Chrome's canceller
// adapts to whatever ran before (Voice Quality's centroid +4–15 Hz with it on); off, a run doesn't depend on the last.
const AEC_OFF = () => {
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = c => gum(c && c.audio ? { ...c, audio: { ...(typeof c.audio === 'object' ? c.audio : {}), echoCancellation: false } } : c);
};
async function oneRun(b, dir, state, tools, stim, sync = false) {
  const syn = SYNTH[stim];
  const { ctx, page, errors } = await C.openPage(b, { dir, theme: 'light', storageState: state,
    prepare: async c => { await c.addInitScript(AEC_OFF); if (syn) await SYN.attach(c, S.STIM.steady, { level: syn.level, sync: false, offset: 0 });
      else if (sync) await SYN.attach(c, stimFile(stim), { level: 1, sync: true, offset: 0 }); } }); // step 0: the synced take
  const out = {};
  try {
    await C.clearOverlays(page); await page.evaluate(T.CAPTURE_TAP); await S.warmMic(page);
    if (syn) await page.evaluate(({ late, melody }) => { window.__rhythmLate = late || 0; window.__leadLine = !!melody; }, { late: syn.late, melody: syn.melody });
    for (const tool of tools) {
      await tool.open(page); await C.sleep(300);
      await page.evaluate(() => { window.__caps = []; });
      const { started, done } = await T.runTake(page, tool);
      await C.sleep(800);
      if (tool.nums) { // a 4b tool: its numbers from its own state and display (tools4b.js)
        const nums = await page.evaluate(`(${tool.nums})()`); await T.restoreRange(page);
        out[tool.key] = { started, done, nums };
      } else {
        const r = await T.readTake(page, tool); await T.restoreRange(page);
        out[tool.key] = { started, done, raw: r, nums: flatten(tool, r) };
      }
      await page.evaluate(() => stopAllActiveSessions()); await C.sleep(300);
    }
  } finally { out.__errors = errors.slice(); await ctx.close(); }
  return out;
}
// a throwaway account's session (deleted at exit)
async function freshState(dir) {
  const b0 = await C.chromium.launch(); const { ctx, page } = await C.openPage(b0, { dir }); await C.signUp(page, 'dvsc', 'Score Check');
  const st = await ctx.storageState(); await ctx.close(); await b0.close(); return st;
}

const median = a => { const v = a.filter(x => x !== null && x !== undefined); if (!v.length) return null; if (typeof v[0] === 'string') { const c = {}; v.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((x, y) => y[1] - x[1])[0][0]; } const s = v.slice().sort((x, y) => x - y); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

(async () => {
  S.ensureStimuli(); if (STIMS.includes('vibrato')) ensureVib();
  if (arg('--aa')) { // the A/A range from another run: per stimulus, min–max of Rhythm's average over both sides
    const j = JSON.parse(fs.readFileSync(arg('--aa'), 'utf8')); RHYTHM_AA = {};
    for (const [st, d] of Object.entries(j.stims || {})) { const v = ['master', 'branch'].flatMap(sd => (d[sd] || []).map(r => r.rhythm && r.rhythm.nums.average)).filter(x => typeof x === 'number');
      if (v.length && st !== 'steady' && st !== 'sharp') RHYTHM_AA[st] = [Math.min(...v), Math.max(...v)]; }
  }
  const BRANCH_URL = arg('--branch-url'), dirs = { master: C.buildDir(BASE), branch: BRANCH_URL || C.buildDir(arg('--branch-ref') || null) };
  const data = arg('--resume') ? JSON.parse(fs.readFileSync(arg('--resume'))) : { base: BASE, runs: RUNS, tools: TOOLS.map(t => t.key), stims: {} };
  log(`scores ${stamp}  ${BASE} vs branch (${BRANCH_URL || arg('--branch-ref') || 'working copy'})  ${RUNS} runs per side  stimuli ${STIMS.join(', ')}  tools ${TOOLS.map(t => t.key).join(', ')}  ${SYNC ? 'synced take: ' + (TOOLS.filter(t => STIMS.some(st => toolStims(t).includes(st) && synced(t, st))).map(t => t.key).join(', ') || 'none') : 'fake mic (--no-sync)'}`);
  // the same account on the site: its session is in the local origin's localStorage (same backend)
  const onSite = st => { if (BRANCH_URL) st.origins = [...st.origins, ...st.origins.map(o => ({ ...o, origin: new URL(BRANCH_URL).origin }))]; return st; };
  const state = onSite(await freshState(dirs.master));
  let fail = 0;
  try {
    for (const stim of STIMS) {
      const st = data.stims[stim] = data.stims[stim] || { master: [], branch: [] };
      const tools = toolsFor(stim); if (!tools.length) continue;
      // Release D4 (Survey D d): a browser of its own per run, so the file-backed fake mic starts each run at the start of
      // its file (one browser loops it on, and Emotion Mode's take landed wherever the loop was: 77 or 87).
      const launch = sync => SYNTH[stim] || sync ? SYN.launch() : S.launchMic(stimFile(stim));
      // step 0: the synced tools on one page, the rest on another (each its own browser), merged into one run
      const groups = [tools.filter(t => synced(t, stim)), tools.filter(t => !synced(t, stim))].filter(g => g.length);
      {
        for (let k = 0; k < RUNS; k++) for (const side of k % 2 && !ALTERNATE ? ['branch', 'master'] : ['master', 'branch']) {
          if (st[side].length > k) continue;
          const t0 = Date.now(), r = { __errors: [] };
          for (const g of groups) { const sync = synced(g[0], stim), b = await launch(sync);
            const rg = await oneRun(b, dirs[side], g.some(t => t.fresh) ? onSite(await freshState(dirs.master)) : state, g, stim, sync).finally(() => b.close());
            Object.assign(r, rg, { __errors: [...r.__errors, ...rg.__errors] }); }
          st[side].push(r);
          log(`${stim} ${side.padEnd(6)} #${k + 1} (${Math.round((Date.now() - t0) / 1000)} s): ` + tools.map(t => `${t.key} ${r[t.key].done ? '' : '(not done) '}${JSON.stringify(Object.fromEntries(Object.entries(r[t.key].nums).filter(([n]) => /score$|big|overall|type|^pitch$|accuracy$|average|rate|^ok$|%$/.test(n))))}`).join(' · ') + (r.__errors.length ? ` · page errors: ${r.__errors.slice(0, 2).join(' | ')}` : ''));
          fs.writeFileSync(OUT + '.json', JSON.stringify(data));
        }
      }
    }
    // the table
    for (const stim of STIMS) {
      log(`\n== ${stim}: median of ${RUNS} runs, master → branch (gate ±${TOL})`);
      for (const tool of toolsFor(stim)) {
        const names = [...new Set(['master', 'branch'].flatMap(s => data.stims[stim][s].flatMap(r => Object.keys(r[tool.key].nums))))];
        log(`-- ${tool.name}`);
        for (const n of names) {
          const m = median(data.stims[stim].master.map(r => r[tool.key].nums[n])), b = median(data.stims[stim].branch.map(r => r[tool.key].nums[n]));
          const aa = tool.key === 'rhythm' && RHYTHM_AA[stim];
          const reported = tool.key === 'rhythm' && RHYTHM_REPORTED.test(n), byRange = aa && RHYTHM_GATED.includes(n);
          const mv = data.stims[stim].master.map(r => r[tool.key].nums[n]).filter(x => typeof x === 'number');
          const mr = mv.length ? [Math.min(...mv), Math.max(...mv)] : null;
          // PHASE8.md decision: a SPREAD value is gated by master's own (A/A) range or ±1% of master's median, whichever
          // is wider (and never tighter than ±TOL).
          const bySpread = !byRange && typeof m === 'number' && spreadOf(tool.key, stim, n);
          const pct = typeof m === 'number' ? Math.abs(m) * 0.01 : 0;
          const sg = bySpread ? [Math.min(mr[0], m - pct, m - TOL), Math.max(mr[1], m + pct, m + TOL)] : null;
          const ex = !reported && expectedOf(tool.key, stim, n);
          const ok = reported ? true : ex ? typeof b === 'number' && b >= ex[0] && b <= ex[1] : byRange ? b !== null && b >= aa[0] && b <= aa[1]
            : bySpread ? typeof b === 'number' && b >= sg[0] && b <= sg[1]
            : typeof m === 'string' || typeof b === 'string' ? m === b : (m === null && b === null) || (m !== null && b !== null && Math.abs(b - m) <= TOL);
          if (!ok) fail++;
          const runs = s => data.stims[stim][s].map(r => r[tool.key].nums[n] ?? '—').join('/');
          const how = reported ? '  [reported]' : ex ? `  [expected ${ex[0]}–${ex[1]}, RELEASE_E.md]` : byRange ? `  [A/A range ${aa[0]}–${aa[1]}]` : bySpread ? `  [master's range ${mr[0]}–${mr[1]} or ±1%: ${+sg[0].toFixed(1)}–${+sg[1].toFixed(1)}]` : '';
          log(`   ${reported ? '·' : ok ? '✓' : '✗'} ${n.padEnd(26)} ${String(m ?? '—').padStart(7)} → ${String(b ?? '—').padEnd(7)} (master ${runs('master')}; branch ${runs('branch')})${how}`);
        }
        const notDone = ['master', 'branch'].flatMap(s => data.stims[stim][s].map((r, i) => r[tool.key].done && r[tool.key].started ? null : `${s} #${i + 1}`)).filter(Boolean);
        if (notDone.length) { fail++; log(`   ✗ take did not start or finish: ${notDone.join(', ')}`); }
      }
    }
  } finally {
    log(`\nGATE: ${fail ? fail + ' differences beyond the gate' : 'every gated value within its gate'} (±${TOL}; Rhythm's average within the A/A range ${JSON.stringify(RHYTHM_AA)}, its per-beat values reported; master's own range or ±1%, whichever is wider, on ${Object.keys(SPREAD).join(', ')})`);
    log(`log: ${path.relative(C.ROOT, OUT)}.log  json: ${path.relative(C.ROOT, OUT)}.json`);
    process.exitCode = fail ? 1 : 0;
    C.cleanup();
  }
})();
