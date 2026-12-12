// Phase 4b guard (PHASE4B.md §1b): the three live tools (tools4b.js: Register Coach, Live Feedback, Resonance) show the
// same readings on master and on the branch. Each run: a page signed in (one throwaway account, deleted at exit), the
// fake mic singing (stage.js: the steady A4, or the same note 40 cents sharp), the tool started through its own button
// and its readout sampled at 4, 5, 6 and 7 s after the page opened the mic (tools4b.js readout: Register Coach's note, chest score, zone, pushing and
// clean crossing; Live Feedback's four rows' states and the pitch row's cents; Resonance's zone, steadiness and ripple),
// then stopped. 3 runs per side, sides alternating, local builds, production backend.
// Register Coach on master reads nothing on a fresh page (its UI waits for the analyser only initAudio sets), so there
// the Tuner is started and stopped first in the same page; on the branch it runs on a fresh page (fix 2.8).
// The fake mic plays its file from the moment the mic opens, and the steady file's tone colour moves (Register Coach's
// chest score swings between about 15 and 70 over seconds), so the sample times count from getUserMedia, not from Start:
// both sides read the same part of the file whether the Tuner opened the mic first or the tool did.
// Gate: per reading and moment, the median on the branch within ±2 of master's (states and notes equal).
// 4b.1 (the user's decision 2): Resonance's ripple and steadiness are compared by the range of the three runs: the
// branch's min–max overlaps master's (±2). Ripple moves in steps of 9 and flips between values on master itself.
// Both stimuli turn quiet and dark at 5.7–6.4 s (and again near 7.5 s): a sample inside that change is tens of ms
// from a very different reading; --at picks other times (ms after the mic opened).
// [--branch-url https://…]: the branch side is that site (production after a deploy) instead of the working copy.
// [--branch-ref <git ref>]: the branch side is that ref's build (--branch-ref master: an A/A run; release M's local A/B).
// Release N step 0 (SURVEY_STABILITY.md): the synced take by default. Each page's mic is the synthetic mic (synthmic.js)
// playing the stimulus file, restarted from its first sample when the tool starts (window.__t0 just before its Start), and
// the sample times count from that restart, so every run reads the same stretch of the take (the fake mic played on from
// getUserMedia, and Register Coach on master opened it earlier through the Tuner: each run heard a different stretch).
// --no-sync: the fake mic as before (the times from getUserMedia).
// Release N part 6 (RELEASE_N.md): Resonance's ripple with the 4-cent band (RES_RIPPLE_BAND). Each run notes whether its
// build has the band. Branch with it, master without (N's A/B): the branch's ripple is checked against what it should read,
// not against master: steady and sharp ripple ≤ 9 and calm (rippling 0) in every reading, "vibrato" (5.5 Hz ±40 ct on A4,
// --stims vibrato) ripple ≥ 54 and rippling in every reading. Both with it: ripple ±9 (one step) on the medians and
// rippling equal, in place of the overlap of ranges (which let 9–54 against 9–54 through). Neither: as before.
// Usage: node scripts/design-verify/live.js [--no-sync] [--base master] [--branch-url https://…] [--runs 3] [--at 4000,5000,6000,7000] [--tools register,livefeedback,resonance] [--stims steady,sharp]
const path = require('path'), fs = require('fs');
const SYN = require('./synthmic'), C = require('./common'), S = require('./stage'), T4 = require('./tools4b');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const BASE = arg('--base') || 'master', RUNS = +(arg('--runs') || 3), TOL = 2, AT = (arg('--at') || '4000,5000,6000,7000').split(',').map(Number); // ms after the mic opened
const SYNC = !process.argv.includes('--no-sync');
let STIM_NOW = 'steady';
// in the page, before the app: when the mic stream first arrives
const GUM = () => { const md = navigator.mediaDevices; if (!md) return; const g = md.getUserMedia.bind(md);
  md.getUserMedia = async c => { const st = await g(c); if (!window.__gumAt) window.__gumAt = performance.now(); return st; }; };
const RANGED = ['ripple', 'steadiness']; // Resonance's, compared by range (4b.1)
const RIPPLE_STEP = 9, RIPPLE_EXPECT = { steady: { ripple: [0, 9], rippling: [0, 0] }, sharp: { ripple: [0, 9], rippling: [0, 0] }, vibrato: { ripple: [54, 100], rippling: [1, 1] } };
const ONLY = arg('--tools') ? arg('--tools').split(',') : null, STIMS = (arg('--stims') || 'steady,sharp').split(',');
const TOOLS = T4.LIVE.filter(t => !ONLY || ONLY.includes(t.key));
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const OUT = path.join(__dirname, 'logs', `live-${stamp}`); fs.mkdirSync(path.dirname(OUT), { recursive: true });
const logf = fs.createWriteStream(OUT + '.log'); const log = (...a) => { const s = a.join(' '); console.log(s); logf.write(s + '\n'); };

// one tool on a fresh page: [{ at, ...readout }]
async function oneRun(b, dir, state, tool, side) {
  const { ctx, page, errors } = await C.openPage(b, { dir, theme: 'light', storageState: state, prepare: async c => { await c.addInitScript(GUM);
    if (SYNC) await SYN.attach(c, S.STIM[STIM_NOW], { level: 1, sync: true, offset: 0 }); } });
  try {
    await C.clearOverlays(page);
    if (tool.key === 'register' && side === 'master') { await S.startTuner(page); await C.sleep(800); await S.stopTuner(page); await C.sleep(500); }
    await tool.open(page); await C.sleep(300);
    if (SYNC) await page.evaluate(() => { window.__t0 = performance.now(); }); // restarts the take (synthmic.js sync)
    await tool.act(page);
    const started = await page.waitForFunction(`(${tool.busy})()`, null, { timeout: 8000 }).then(() => true, () => false);
    // the readouts at fixed times from the moment the mic opened (the fake file's own clock)
    const samples = await page.evaluate(async ({ src, at }) => {
      const f = new Function('return (' + src + ')()'), t0 = window.__stabRestartAt ?? window.__gumAt ?? performance.now(), out = [];
      for (const ms of at) { while (performance.now() - t0 < ms) await new Promise(r => setTimeout(r, 5)); out.push({ at: ms, ...f() }); }
      return out;
    }, { src: tool.readout.toString(), at: AT });
    await tool.stop(page); await C.sleep(400);
    const stopped = await page.evaluate(`!(${tool.busy})()`);
    const band = await page.evaluate(() => typeof RES_RIPPLE_BAND !== 'undefined');
    return { started, stopped, samples, band, errors: errors.slice() };
  } finally { await page.evaluate(() => stopAllActiveSessions()).catch(() => {}); await ctx.close(); }
}

const median = a => { const v = a.filter(x => x !== null && x !== undefined); if (!v.length) return null; if (typeof v[0] === 'string') { const c = {}; v.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((x, y) => y[1] - x[1])[0][0]; } const s = v.slice().sort((x, y) => x - y); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

(async () => {
  S.ensureStimuli();
  const BRANCH_URL = arg('--branch-url'), dirs = { master: C.buildDir(BASE), branch: BRANCH_URL || C.buildDir(arg('--branch-ref') || null) };
  if (STIMS.includes('vibrato')) S.ensureVib();
  log(`live ${stamp}  ${BASE} vs branch (${BRANCH_URL || arg('--branch-ref') || 'working copy'})  ${RUNS} runs per side  stimuli ${STIMS.join(', ')}  tools ${TOOLS.map(t => t.key).join(', ')}  samples at ${AT.join(', ')} ms  ${SYNC ? 'synced take' : 'fake mic (--no-sync)'}`);
  let state;
  { const b0 = await C.chromium.launch(); const { ctx, page } = await C.openPage(b0, { dir: dirs.master }); await C.signUp(page, 'dvlive', 'Live Check'); state = await ctx.storageState(); await ctx.close(); await b0.close(); }
  // the same account on the site: its session is in the local origin's localStorage (same backend)
  if (BRANCH_URL) state.origins = [...state.origins, ...state.origins.map(o => ({ ...o, origin: new URL(BRANCH_URL).origin }))];
  const data = {}; let fail = 0;
  try {
    for (const stim of STIMS) {
      STIM_NOW = stim; const b = SYNC ? await SYN.launch() : await S.launchMic(S.STIM[stim]);
      try {
        for (const tool of TOOLS) {
          const st = data[`${stim} ${tool.key}`] = { master: [], branch: [] };
          for (let k = 0; k < RUNS; k++) for (const side of k % 2 ? ['branch', 'master'] : ['master', 'branch']) {
            const r = await oneRun(b, dirs[side], state, tool, side); st[side].push(r);
            log(`${stim} ${tool.key} ${side.padEnd(6)} #${k + 1}: ${r.started ? '' : '(did not start) '}${r.stopped ? '' : '(did not stop) '}${r.samples.map(s => JSON.stringify(Object.fromEntries(Object.entries(s).filter(([n]) => n !== 'at')))).join(' ')}${r.errors.length ? ' · page errors: ' + r.errors.slice(0, 2).join(' | ') : ''}`);
            fs.writeFileSync(OUT + '.json', JSON.stringify(data));
          }
        }
      } finally { await b.close(); }
    }
    for (const stim of STIMS) for (const tool of TOOLS) {
      const st = data[`${stim} ${tool.key}`];
      log(`\n== ${stim} · ${tool.name}: median of ${RUNS} runs, master → branch (gate ±${TOL})`);
      const names = [...new Set(['master', 'branch'].flatMap(s => st[s].flatMap(r => r.samples.flatMap(x => Object.keys(x)))))].filter(n => n !== 'at');
      for (const [i, at] of AT.entries()) for (const n of names) {
        const vals = s => st[s].map(r => r.samples[i] ? r.samples[i][n] : null);
        const m = median(vals('master')), b = median(vals('branch'));
        const band = s => st[s].length && st[s].every(r => r.band), ripple = tool.key === 'resonance' && (n === 'ripple' || n === 'rippling');
        const expect = ripple && band('branch') && !band('master') && RIPPLE_EXPECT[stim] && RIPPLE_EXPECT[stim][n]; // part 6: the branch against what it should read
        const bothBand = ripple && band('branch') && band('master');
        const byRange = !expect && !bothBand && tool.key === 'resonance' && RANGED.includes(n), num = s => vals(s).filter(v => typeof v === 'number');
        const span = s => num(s).length ? [Math.min(...num(s)), Math.max(...num(s))] : null, mr = byRange && span('master'), br = byRange && span('branch');
        const ok = expect ? vals('branch').every(v => typeof v === 'number' && v >= expect[0] && v <= expect[1])
          : bothBand ? (n === 'rippling' ? m === b : m !== null && b !== null && Math.abs(b - m) <= RIPPLE_STEP)
          : byRange ? (!mr && !br) || (!!mr && !!br && br[0] <= mr[1] + TOL && br[1] >= mr[0] - TOL)
          : typeof m === 'string' || typeof b === 'string' ? m === b : (m === null && b === null) || (m !== null && b !== null && Math.abs(b - m) <= TOL);
        if (!ok) fail++;
        log(`   ${ok ? '✓' : '✗'} ${(at / 1000 + ' s ' + n).padEnd(26)} ${String(m ?? '—').padStart(7)} → ${String(b ?? '—').padEnd(7)} (master ${vals('master').map(v => v ?? '—').join('/')}; branch ${vals('branch').map(v => v ?? '—').join('/')})${byRange ? `  [ranges ${mr ? mr.join('–') : '—'} / ${br ? br.join('–') : '—'}]` : expect ? `  [the band: every branch reading in ${expect.join('–')}]` : bothBand ? `  [both with the band: ${n === 'rippling' ? 'equal' : '±' + RIPPLE_STEP}]` : ''}`);
      }
      const bad = ['master', 'branch'].flatMap(s => st[s].map((r, i) => r.started && r.stopped ? null : `${s} #${i + 1}`)).filter(Boolean);
      if (bad.length) { fail++; log(`   ✗ did not start or stop: ${bad.join(', ')}`); }
    }
  } finally {
    log(`\nGATE: ${fail ? fail + ' differences beyond ±' + TOL : 'every median within ±' + TOL}`);
    log(`log: ${path.relative(C.ROOT, OUT)}.log  json: ${path.relative(C.ROOT, OUT)}.json`);
    process.exitCode = fail ? 1 : 0;
    C.cleanup();
  }
})();
