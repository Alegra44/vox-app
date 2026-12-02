// VL_READ_LIMIT (design/reliability/VL_READ_LIMIT.md): the vocal-load start's 10 s limit, on the LOCAL stack through the
// slow proxy (VOX_BACKEND=local, scripts/localBackend.js), whose hold() holds one GET /me/vocal-load?day=….
// The singing is the app's own vlFeed called from the page at ~60 frames/s (a sung tone at singing level: what a mic loop
// passes it), so each case controls exactly when the session starts, stops and goes quiet.
//   a  the read held forever: the session is ready by 10 s, built from the device; the tab closed at 12 s (its
//      vocal-load PUTs refused meanwhile, so the checkpoint can only travel in the outbox) leaves the session in the
//      outbox (this device's storage), and a reload delivers it (the row on the server)
//   b  five stored sessions (≥ 60 s each, so the baseline uses them); a session with the read answered normally, then
//      one with the read held: the baseline built at the limit from the cache equals the server's, and the frames the
//      normal session recorded give the same session load through both baselines
//   c  a read answering at ~12 s, with a session on the server the page doesn't know about yet: one session (one
//      session id written, one finish), the shown total moves to the server's figure when the answer comes, and the
//      finished total counts the session once (it equals the server's day total)
//   c2 the same with the answer at ~18 s, after this session has written a checkpoint (a 6 s pause): the answer's load
//      already holds that checkpoint, so the shown prior is the other session's 300, not 300 + the checkpoint
// Usage: node scripts/vl-read-limit/vlcheck.js [a b c] [--base <git ref>]   (--base: that ref's page, e.g. master: the
// contrast; a on master is expected to lose the session)
const C = require('../design-verify/common'), VT = require('../vocal-load-verify/vltrace');
const { db } = require('../choir-verify/testAccounts');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const BASE = arg('--base'), WANT = process.argv.slice(2).filter(a => /^(a|b|c|c2)$/.test(a));
const CASES = WANT.length ? WANT : ['a', 'b', 'c', 'c2'];
if (typeof global.__voxHold !== 'function') { console.error('needs the local stack with the slow proxy (VOX_BACKEND=local)'); process.exit(2); }
const READ = /\/me\/vocal-load\?day=/;
let pass = 0, fail = 0;
const check = (label, ok, detail = '') => { ok ? pass++ : fail++; console.log(`  ${ok ? '✓' : '✗'} ${label}${detail ? ': ' + detail : ''}`); };

// in the page: sing (vlFeed) until stopped; quiet frames keep the session open without singing
const SINGER = () => {
  window.__sing = (mode) => {
    clearInterval(window.__singT);
    if (mode === 'stop') return;
    const n = 1024, buf = new Float32Array(n); let k = 0;
    window.__singT = setInterval(() => {
      const f0 = mode === 'quiet' ? -1 : [220, 247, 262, 294][Math.floor(k / 90) % 4], amp = mode === 'quiet' ? 0.0005 : 0.08 + 0.04 * Math.sin(k / 40);
      for (let i = 0; i < n; i++) buf[i] = amp * Math.sin(2 * Math.PI * (f0 > 0 ? f0 : 100) * i / 48000);
      k++; vlFeed(f0, buf);
    }, 16);
  };
  // every session the engine builds: its baseline and the frames pushed into it
  const cs = VocalLoad.createSession; window.__sessions = [];
  VocalLoad.createSession = function (baseline, opts) {
    const s = cs.apply(this, arguments), rec = { baseline: JSON.parse(JSON.stringify(baseline)), prior: opts && opts.priorLoadToday, frames: [] };
    window.__sessions.push(rec);
    const push = s.push; s.push = f => { rec.frames.push({ dt: f.dt, rms: f.rms, f0: f.f0 }); return push(f); };
    return s;
  };
};
async function open(b, state) {
  const o = await C.openPage(b, { dir: BASE ? C.buildDir(BASE) : undefined, storageState: state, prepare: ctx => ctx.addInitScript(VT.INIT) });
  await C.clearOverlays(o.page);
  await o.page.evaluate(SINGER);
  return o;
}
const uidOf = page => page.evaluate(() => profile.id);
const rows = uid => db(`select session_id as id, active_seconds::float as secs, load::float as load from public.vocal_load_sessions where user_id = '${uid}' order by started_at`);
const now = page => page.evaluate(() => performance.now());
const state = page => page.evaluate(() => { const r = vlRun; return r ? { ready: r.ready, built: r.built || null, prior: r.prior, pct: r.pct, written: r.written } : null; });
const gauge = page => page.evaluate(() => { const v = document.querySelector('.vl-gauge-val'); return { pct: vlPercent(), text: v && v.textContent }; });
// a stored session for this user through the api, as the app's checkpoint would send it
const putSession = (page, s) => page.evaluate(async s => {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(API_BASE + '/me/vocal-load/sessions/' + crypto.randomUUID(), { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token, apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify({ day: todayStr(), startedAt: new Date(Date.now() - s.ago).toISOString(), tzOffsetMin: -new Date().getTimezoneOffset(), activeSeconds: s.secs, load: s.load, medianRms: s.rms, p5Midi: s.p5, p95Midi: s.p95, ended: true }) });
  return r.status;
}, s);

async function caseA(b) {
  console.log(`\na) the read held forever${BASE ? ` (page: ${BASE})` : ''}`);
  const { ctx, page } = await open(b); await C.signUp(page, 'vlra'); const uid = await uidOf(page);
  await C.sleep(1500); // the sign-in's own day read is done
  await ctx.route(/\/me\/vocal-load\/sessions\//, r => r.request().method() === 'PUT' ? r.abort() : r.fallback()); // checkpoints can only wait in the outbox
  const held = global.__voxHold(READ, Infinity);
  const t0 = await now(page); await page.evaluate(() => __sing('sing'));
  await page.waitForFunction(() => vlRun && vlRun.ready, null, { timeout: 11500 }).catch(() => {});
  const ready = await state(page), tReady = (await now(page)) - t0;
  check('the session is ready by 10 s', !!(ready && ready.ready) && tReady < 10800, `${ready ? `ready ${ready.ready}, built ${ready.built}` : 'no session'} at ${Math.round(tReady)} ms`);
  await C.sleep(Math.max(0, 12000 - ((await now(page)) - t0)));
  await page.close({ runBeforeUnload: true }); await C.sleep(1500);
  const st = await ctx.storageState(), ls = (st.origins.find(o => o.localStorage.some(x => x.name === 'vl-outbox:' + uid)) || { localStorage: [] }).localStorage.find(x => x.name === 'vl-outbox:' + uid);
  const entries = ls ? Object.values(JSON.parse(ls.value).entries || {}) : [];
  check('the tab closed at 12 s: its checkpoint is in the outbox', entries.length === 1 && entries[0].payload.activeSeconds > 5, entries.map(e => `${e.payload.activeSeconds} s, load ${e.payload.load.toFixed(2)}`).join('; ') || 'outbox empty');
  const before = rows(uid);
  check('nothing reached the server before the reload (PUTs refused)', before.length === 0, `${before.length} row(s)`);
  await ctx.close(); held.then(() => {});
  const { ctx: ctx2, page: p2 } = await open(b, st); // the same device, a new tab: the outbox drains
  await p2.waitForFunction(uid => { const b = vlOutbox(); return b && b.size() === 0; }, uid, { timeout: 30000 }).catch(() => {});
  await C.sleep(1500);
  const after = rows(uid);
  check('after the reload the session is on the server', after.length === 1 && entries.length === 1 && Math.abs(after[0].secs - entries[0].payload.activeSeconds) < 0.01,
    after.map(r => `${r.secs} s, load ${r.load.toFixed(2)}`).join('; ') || 'no row');
  await ctx2.close();
}

async function caseB(b) {
  console.log('\nb) the same singing, the read answered vs the 10 s fallback from the cache');
  const { ctx, page } = await open(b); await C.signUp(page, 'vlrb'); const uid = await uidOf(page);
  const seeds = [[75, 0.050, 50, 64], [90, 0.062, 48, 66], [120, 0.041, 52, 63], [65, 0.055, 47, 67], [80, 0.048, 49, 65]];
  const sts = []; for (const [i, [secs, rms, p5, p95]] of seeds.entries()) sts.push(await putSession(page, { ago: (6 - i) * 3600e3, secs, load: secs * 2.2, rms, p5, p95 }));
  check('five stored sessions (≥ 60 s)', sts.every(s => s === 200), sts.join(','));
  const st0 = await ctx.storageState(); await ctx.close();
  const { ctx: c2, page: p } = await open(b, st0); // loadVocalLoadToday reads them (and the cache holds them)
  await C.sleep(2000);
  // the normal session
  await p.evaluate(() => __sing('sing')); await C.sleep(8000); await p.evaluate(() => { __sing('stop'); vlEnd(); });
  await p.waitForFunction(() => vlRun === null, null, { timeout: 10000 }).catch(() => {}); await C.sleep(3000);
  // the held one
  global.__voxHold(READ, 30000);
  await p.evaluate(() => __sing('sing'));
  await p.waitForFunction(() => vlRun && vlRun.ready, null, { timeout: 11500 }).catch(() => {});
  const s2 = await state(p); await p.evaluate(() => { __sing('stop'); vlEnd(); });
  const [N, F] = await p.evaluate(() => window.__sessions.slice(-2));
  check('the second session was built at the limit, from the cache', s2 && s2.built === 'limit-cache', s2 ? s2.built : 'no session');
  check('the baseline from the cache equals the server\'s', JSON.stringify(N.baseline) === JSON.stringify(F.baseline) && N.baseline.sessionsUsed === 5,
    `server ${JSON.stringify(N.baseline)} · cache ${JSON.stringify(F.baseline)}`);
  const replay = await p.evaluate(([N, F]) => ['N', 'F'].map(k => { const s = VocalLoad.createSession(k === 'N' ? N.baseline : F.baseline); N.frames.forEach(f => s.push(f)); return s.finish().load; }), [N, F]);
  check('the recorded singing gives the same session load through both', Math.abs(replay[0] - replay[1]) < 1e-9 && replay[0] > 0, `${replay[0].toFixed(4)} vs ${replay[1].toFixed(4)} (${N.frames.length} frames)`);
  await c2.close();
}

async function caseC(b) {
  console.log('\nc) the read answering at ~12 s');
  const { ctx, page } = await open(b); await C.signUp(page, 'vlrc'); const uid = await uidOf(page);
  await C.sleep(1500);
  const known = await page.evaluate(() => vlDay.load);
  check('a session the page doesn\'t know about yet, stored on the server', await putSession(page, { ago: 600e3, secs: 40, load: 300, rms: 0.05, p5: 50, p95: 64 }) === 200, `the page's total ${known}`);
  const held = global.__voxHold(READ, 10500); // + the drain and the proxy's own delay: about 12 s after the start
  await VT.take(page);
  const t0 = await now(page); await page.evaluate(() => __sing('sing'));
  await page.waitForFunction(() => vlRun && vlRun.ready, null, { timeout: 11500 }).catch(() => {});
  const atLimit = await state(page), g0 = await gauge(page);
  const h = await held, tAns = (await now(page)) - t0; await C.sleep(800);
  const late = await state(page), g1 = await gauge(page);
  console.log(`      the read answered ${h.answeredAt - h.sentAt} ms after it was sent; ~${Math.round(tAns)} ms after the start`);
  check('built at the limit', atLimit && atLimit.built && atLimit.built.startsWith('limit'), atLimit && atLimit.built);
  check('the late answer moved the shown total to the server\'s figure', late && Math.abs(late.prior - 300) < 0.01 && g1.pct > g0.pct + 300 / 6800 * 100 - 0.5,
    `prior ${atLimit && atLimit.prior} → ${late && late.prior && late.prior.toFixed(2)} (written ${late && late.written}); gauge ${g0.text} → ${g1.text}`);
  await C.sleep(Math.max(0, 16000 - ((await now(page)) - t0)));
  await page.evaluate(() => { __sing('stop'); vlEnd(); });
  await page.waitForFunction(() => vlRun === null, null, { timeout: 10000 }).catch(() => {});
  await page.waitForFunction(() => { const b = vlOutbox(); return b && b.size() === 0; }, null, { timeout: 30000 }).catch(() => {}); await C.sleep(1500);
  const tr = await VT.take(page), starts = tr.filter(e => e.op === 'start' && e.run != null), fins = tr.filter(e => e.op === 'finish');
  const ids = new Set(tr.filter(e => e.op === 'write').map(e => e.run));
  const rs = rows(uid), sessions = await page.evaluate(() => window.__sessions.length), total = await page.evaluate(() => vlDay.load);
  const dayTotal = rs.reduce((a, r) => a + r.load, 0);
  check('one session: one built, one finish, one row besides the stored one', starts.length === 1 && fins.length === 1 && sessions === 1 && rs.length === 2 && ids.size === 1,
    `${starts.length} start, ${fins.length} finish, ${sessions} built, ${rs.length} rows, written as ${[...ids].join(',')}`);
  check('the finished total counts it once (= the server\'s day total)', Math.abs(total - dayTotal) < 0.01, `page ${total.toFixed(2)}, server ${dayTotal.toFixed(2)}`);
  await ctx.close();
}

async function caseC2(b) {
  console.log('\nc2) the read answering at ~18 s, after a checkpoint of this session');
  const { ctx, page } = await open(b); await C.signUp(page, 'vlrd'); const uid = await uidOf(page);
  await C.sleep(1500);
  check('a session the page doesn\'t know about yet, stored on the server', await putSession(page, { ago: 600e3, secs: 40, load: 300, rms: 0.05, p5: 50, p95: 64 }) === 200);
  const held = global.__voxHold(READ, 16500);
  await VT.take(page);
  const t0 = await now(page); await page.evaluate(() => __sing('sing'));
  await page.waitForFunction(() => vlRun && vlRun.ready, null, { timeout: 11500 }).catch(() => {});
  const atLimit = await state(page);
  await page.evaluate(() => __sing('quiet')); // a pause: the checkpointer writes after 5 s of it
  await page.waitForFunction(() => vlRun && vlRun.written > 0, null, { timeout: 9000 }).catch(() => {});
  const before = await state(page); await page.evaluate(() => __sing('sing'));
  const h = await held, tH = await now(page);
  // vlFetchDay reads the day again (at most twice) when a checkpoint was confirmed while the held read was out
  await page.waitForFunction(() => vlRun && vlRun.prior > 0, null, { timeout: 8000 }).catch(() => {});
  console.log(`      the answer applied ${Math.round((await now(page)) - tH)} ms after the held read answered`);
  const late = await state(page), g1 = await gauge(page), sess = await page.evaluate(() => vlRun && vlRun.session.snapshot().load);
  console.log(`      the read answered ${h.answeredAt - h.sentAt} ms after it was sent; ~${Math.round((await now(page)) - t0)} ms after the start`);
  check('built at the limit, a checkpoint written before the answer', atLimit && /^limit/.test(atLimit.built) && before && before.written > 0, `${atLimit && atLimit.built}, written ${before && before.written && before.written.toFixed(2)}`);
  check('the late answer: prior = the other session only (the checkpoint taken out)', late && Math.abs(late.prior - 300) < 0.01,
    `prior ${late && late.prior.toFixed(2)}, written ${late && late.written.toFixed(2)}, session ${sess && sess.toFixed(2)}; gauge ${g1.text}`);
  await C.sleep(1500); await page.evaluate(() => { __sing('stop'); vlEnd(); });
  await page.waitForFunction(() => vlRun === null, null, { timeout: 10000 }).catch(() => {});
  await page.waitForFunction(() => { const b = vlOutbox(); return b && b.size() === 0; }, null, { timeout: 30000 }).catch(() => {}); await C.sleep(1500);
  const rs = rows(uid), total = await page.evaluate(() => vlDay.load), dayTotal = rs.reduce((a, r) => a + r.load, 0);
  check('the finished total counts it once (= the server\'s day total)', rs.length === 2 && Math.abs(total - dayTotal) < 0.01, `${rs.length} rows; page ${total.toFixed(2)}, server ${dayTotal.toFixed(2)}`);
  await ctx.close();
}

(async () => {
  const b = await C.chromium.launch();
  try { for (const c of CASES) await G(c, b); }
  catch (e) { fail++; console.log('  ✗ ERROR', e.stack || e); }
  finally { await b.close(); await C.cleanup(); }
  console.log(`\nVLCHECK${BASE ? ' (' + BASE + ')' : ''}: ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`);
  process.exit(fail ? 1 : 0);
})();
async function G(c, b) { return C.G.step(`case ${c}`, 4 * 60, () => ({ a: caseA, b: caseB, c: caseC, c2: caseC2 })[c](b)); }
