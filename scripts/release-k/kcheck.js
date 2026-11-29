// Release K (design/reliability/RELEASE_K.md): loading the account when the first GET /me fails. On the LOCAL stack
// (VOX_BACKEND=local, through the slow proxy). For each answer given to the first GET /me (401, 404, 500, 503, a dropped
// connection), after sign-in and after sign-up, on a fresh page; everything else is the real page and stack. The page is
// sampled every 200 ms for 14 s:
//  - 401, 404: as before K: signed out (profile null), the notice never shown.
//  - 500, 503, dropped: signed in all along once the sign-in modal closes; "Create a free account" never shown; the
//    notice shown, then gone when the page's own retry loads the account (the real row: its id and name); progress
//    loaded with its version.
// Then two cases of what's done while the account is missing (GET /me/progress and GET /me answer 503 until released):
//  - progress: XP earned meanwhile is merged into the row once it loads (server XP + the XP earned), and saved.
//  - profile: a field changed meanwhile (genre) wins over the row's, and is saved.
// Then the Retry button: every GET /me 503 until it's released; Retry loads the account at once.
// Then the older app (OLD_REF, default master: the page before K) with K's api: a plain sign-in loads the account, and
// the first GET /me answered 401, 404 or 503 (K's new answer for a database-side failure) ends signed out, as before K
// for every error.
// Accounts deleted at exit. Usage: VOX_BACKEND=local node scripts/release-k/kcheck.js [only: signin|signup|merge|retry|old]
require('../runguard').auto();
// On the deployed site (DV_URL=https://…, production) only the cases the page alone can make happen: the first GET /me
// answered 503 or dropped, after sign-in and after sign-up (the others need the stack changed).
const PROD = /^https:\/\//.test(process.env.DV_URL || '');
if (process.env.VOX_BACKEND !== 'local' && !PROD) { console.error('kcheck.js: VOX_BACKEND=local, or DV_URL=<the deployed site>'); process.exit(2); }
const C = require('../design-verify/common');
const ONLY = process.argv[2] || '';
const ME = /\/functions\/v1\/api\/me(\?.*)?$/, PROG = /\/functions\/v1\/api\/me\/progress(\?.*)?$/;
const ANSWERS = PROD ? ['503', 'drop'] : ['401', '404', '500', '503', 'drop'];
let pass = 0, fail = 0;
const check = (l, ok, d = '') => { ok ? pass++ : fail++; console.log(`  ${ok ? '✓' : '✗'} ${l.padEnd(84)} ${d}`); };
const state = page => page.evaluate(() => ({
  profile: !!profile, id: profile && profile.id, name: profile && profile.name,
  pending: typeof accountIsPending === 'function' ? accountIsPending() : false,
  modal: document.getElementById('authModalOverlay').style.display !== 'none',
  notice: (() => { const n = document.getElementById('accountLoadNotice'); return !!n && !n.hidden && n.offsetParent !== null; })(),
  createFree: [...document.querySelectorAll('[data-i18n="home_signedout_title"],[data-i18n="dashboard_signedout_h2"]')]
    .some(e => e.offsetParent !== null && e.getBoundingClientRect().height > 0),
  version: progressVersion, xp: progress && progress.xp }));
const fulfil = (r, a) => a === 'drop' ? r.abort('connectionreset')
  : r.fulfill({ status: Number(a), contentType: 'application/json', body: JSON.stringify({ error: `kcheck: ${a}` }) });
// one route for both paths: a GET answered `answer` while the rule says so; everything else goes through
function router(rules) {
  return c => c.route(/\/functions\/v1\/api\/me(\/progress)?(\?.*)?$/, r => {
    const isProg = PROG.test(r.request().url());
    if (r.request().method() === 'GET') for (const rule of rules) if (rule.path === (isProg ? 'progress' : 'me') && rule.left()) return fulfil(r, rule.answer);
    return r.continue();
  });
}
async function fillAuth(page, mode, email, password, name) {
  await page.evaluate(m => { openAuthModal(); setAuthMode(m); }, mode);
  if (mode === 'signup') await page.locator('#authName').fill(name);
  await page.locator('#authEmail').fill(email); await page.locator('#authPassword').fill(password);
}
async function sample(page, ms) {
  const out = []; const t0 = Date.now();
  while (Date.now() - t0 < ms) { out.push({ t: Date.now() - t0, ...(await state(page)) }); await C.sleep(200); }
  return out;
}
const { track } = require('../choir-verify/testAccounts');
const creds = p => ({ email: track(`voxcoach-k${p}-${Date.now()}@example.com`), password: 'K-' + Math.random().toString(36).slice(2) + '!x9' });
async function newAccount(b, p) { // signed up on a page of its own, unrouted, then closed
  const { ctx, page } = await C.openPage(b); const c = creds(p);
  await fillAuth(page, 'signup', c.email, c.password, 'K Singer'); await page.locator('#authCreateBtn').click();
  await page.waitForFunction(() => !!profile && !accountIsPending() && progressVersion !== null && document.getElementById('authModalOverlay').style.display === 'none', null, { timeout: 30000 });
  const id = await page.evaluate(() => profile.id); await ctx.close(); return { ...c, id };
}

async function firstMe(b, mode, answer) {
  const label = `${mode}, first GET /me ${answer === 'drop' ? 'dropped' : answer}`;
  let n = 0; const rule = { path: 'me', answer, left: () => armed && n++ < 1 };
  let armed = false;
  const acct = mode === 'signin' ? await newAccount(b, 'in') : creds('up');
  const { ctx, page } = await C.openPage(b, { prepare: router([rule]) });
  try {
    await fillAuth(page, mode, acct.email, acct.password, 'K Singer');
    armed = true; await page.locator('#authCreateBtn').click();
    const s = await sample(page, 14000);
    const after = s.filter(x => !x.modal), end = s[s.length - 1];
    if (answer === '401' || answer === '404') {
      check(`${label}: as before K, signed out at the end`, !end.profile && !end.pending, JSON.stringify({ profile: end.profile, pending: end.pending }));
      check(`${label}: the notice never shown`, !s.some(x => x.notice));
    } else {
      const firstNotice = s.find(x => x.notice), loaded = s.find(x => x.profile && !x.pending && x.version !== null);
      check(`${label}: signed in all along once the modal closed`, after.length > 0 && after.every(x => x.profile), `${after.filter(x => !x.profile).length} samples signed out`);
      check(`${label}: "Create a free account" never shown`, !after.some(x => x.createFree), `${after.filter(x => x.createFree).length} samples`);
      check(`${label}: the notice shown`, !!firstNotice, firstNotice ? `at ${firstNotice.t} ms` : '');
      check(`${label}: the account loaded by the page's own retry; notice gone`, !!loaded && !end.notice && !end.pending && end.name === 'K Singer',
        loaded ? `loaded at ${loaded.t} ms, name ${end.name}` : JSON.stringify(end));
      if (mode === 'signin') check(`${label}: the real row (its id)`, end.id === acct.id);
    }
    check(`${label}: the first GET /me was given the answer`, n >= 1);
  } finally { await ctx.close(); }
}

async function mergeCases(b) {
  // progress: the row has XP 40; GET /me/progress 503 until released; 7 XP earned meanwhile
  const acct = await newAccount(b, 'mg');
  { const { ctx, page } = await C.openPage(b); await fillAuth(page, 'signin', acct.email, acct.password); await page.locator('#authCreateBtn').click();
    await page.waitForFunction(() => !!profile && !accountIsPending() && progressVersion !== null, null, { timeout: 30000 });
    await page.evaluate(async () => { progress.xp = 40; await saveProgress(); }); await ctx.close(); }
  let hold = true; const rules = [{ path: 'progress', answer: '503', left: () => hold }];
  const { ctx, page } = await C.openPage(b, { prepare: router(rules) });
  try {
    await fillAuth(page, 'signin', acct.email, acct.password); await page.locator('#authCreateBtn').click();
    await page.waitForFunction(() => accountPending.progress && document.getElementById('authModalOverlay').style.display === 'none', null, { timeout: 30000 });
    const mid = await page.evaluate(async () => { progress.xp = (progress.xp || 0) + 7; await saveProgress(); return { xp: progress.xp, notice: !document.getElementById('accountLoadNotice').hidden }; });
    check('progress missing: signed in, the notice shown, XP earned meanwhile kept on the page', mid.notice && mid.xp === 7, JSON.stringify(mid));
    hold = false;
    await page.waitForFunction(() => !accountIsPending(), null, { timeout: 90000 });
    await page.waitForFunction(() => !progressInFlight && !progressDirty(), null, { timeout: 30000 });
    const xp = await page.evaluate(() => progress.xp);
    const srv = await page.evaluate(async () => (await apiFetch('/me/progress')).xp);
    check('progress missing: once loaded, the row\'s XP plus the XP earned (40 + 7), and saved', xp === 47 && srv === 47, `page ${xp}, server ${srv}`);
  } finally { await ctx.close(); }
  // profile: GET /me 503 until released; the genre changed meanwhile
  let hold2 = true; const rules2 = [{ path: 'me', answer: '503', left: () => hold2 }];
  { const { ctx, page } = await C.openPage(b, { prepare: router(rules2) });
    try {
      await fillAuth(page, 'signin', acct.email, acct.password); await page.locator('#authCreateBtn').click();
      await page.waitForFunction(() => accountPending.profile && document.getElementById('authModalOverlay').style.display === 'none', null, { timeout: 30000 });
      await page.evaluate(async () => { profile.genre = 'jazz'; await saveProfile(profile); });
      hold2 = false;
      await page.waitForFunction(() => !accountIsPending(), null, { timeout: 90000 }); await C.sleep(1500);
      const r = await page.evaluate(async () => ({ page: profile.genre, name: profile.name, server: (await apiFetch('/me')).genre }));
      check('profile missing: a field changed meanwhile wins over the row, and is saved', r.page === 'jazz' && r.server === 'jazz' && r.name === 'K Singer', JSON.stringify(r));
    } finally { await ctx.close(); }
  }
}

async function retryButton(b) {
  const acct = await newAccount(b, 'rt');
  let hold = true; const rules = [{ path: 'me', answer: '503', left: () => hold }];
  const { ctx, page } = await C.openPage(b, { prepare: router(rules) });
  try {
    await fillAuth(page, 'signin', acct.email, acct.password); await page.locator('#authCreateBtn').click();
    await page.waitForFunction(() => accountPending.profile && document.getElementById('authModalOverlay').style.display === 'none', null, { timeout: 30000 });
    await C.sleep(9000); // past the first retries (2, 5 s): the next is 15 s away
    const before = await state(page);
    hold = false; const t0 = Date.now();
    await page.locator('#accountLoadRetryBtn').click();
    await page.waitForFunction(() => !accountIsPending(), null, { timeout: 12000 }).catch(() => {});
    const after = await state(page);
    check('Retry: while it fails, signed in and the notice shown', before.profile && before.notice, JSON.stringify({ profile: before.profile, notice: before.notice }));
    check('Retry: loads the account at once; notice gone', !after.pending && !after.notice && after.id === acct.id, `${Date.now() - t0} ms`);
  } finally { await ctx.close(); }
}

async function oldApp(b) {
  const dir = C.buildDir(process.env.OLD_REF || 'master');
  for (const answer of [null, '401', '404', '503']) {
    const label = `older app, sign-in, first GET /me ${answer || 'not touched'}`;
    const acct = await newAccount(b, 'old'); let n = 0;
    const { ctx, page } = await C.openPage(b, { dir, prepare: router(answer ? [{ path: 'me', answer, left: () => n++ < 1 }] : []) });
    try {
      const k = await page.evaluate(() => typeof accountIsPending === 'function');
      await fillAuth(page, 'signin', acct.email, acct.password); await page.locator('#authCreateBtn').click();
      await C.sleep(8000);
      const end = await state(page);
      if (!answer) check(`${label}: signed in, the real row`, !k && end.profile && end.id === acct.id && end.version !== null, JSON.stringify({ k, id: end.id === acct.id, version: end.version }));
      else check(`${label}: signed out, as before K`, !k && !end.profile && !end.notice, JSON.stringify({ k, profile: end.profile }));
    } finally { await ctx.close(); }
  }
}

(async () => {
  const b = await C.chromium.launch();
  try {
    for (const mode of ['signin', 'signup']) {
      if (ONLY && ONLY !== mode) continue;
      for (const a of ANSWERS) await firstMe(b, mode, a);
    }
    if (!PROD && (!ONLY || ONLY === 'merge')) await mergeCases(b);
    if (!PROD && (!ONLY || ONLY === 'retry')) await retryButton(b);
    if (!PROD && (!ONLY || ONLY === 'old')) await oldApp(b);
  } finally { await b.close(); C.cleanup(); }
  console.log(`\nKCHECK: ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
