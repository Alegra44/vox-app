// An account on the live page, end to end: sign up, save progress, sign out; then, in a second browser with nothing stored,
// sign in with the same account and read the progress back (as the page loaded it, and from the api). One throwaway
// account, deleted at the end. Usage: DV_URL=https://… node scripts/design-verify/accountcheck.js
const C = require('./common');
const WANT = { highestMidi: 72, lowestMidi: 48, xp: 35 }; // xp under the first level: no level-up overlay
let bad = 0; const ok = (n, c, d) => { if (!c) bad++; console.log(`  ${c ? '✓' : '✗'} ${n}${d ? ' · ' + d : ''}`); };
const pick = o => o && ({ highestMidi: o.highestMidi, lowestMidi: o.lowestMidi, xp: o.xp });
const same = o => JSON.stringify(o) === JSON.stringify(WANT);
(async () => {
  const b = await C.chromium.launch();
  try {
    console.log(`== accountcheck · ${C.PAGE_URL}`);
    const one = await C.openPage(b, { dir: C.DEPLOY }), p1 = one.page;
    const acc = await C.signUp(p1, 'dvacc', 'Account Check');
    ok('signs up', await p1.evaluate(() => !!profile && !!progress));
    const before = pick(await p1.evaluate(() => apiFetch('/me/progress').then(objSnakeToCamel)));
    ok('starts without the test values', !same(before), JSON.stringify(before));
    await p1.evaluate(async w => { Object.assign(progress, w); await saveProgress(); }, WANT);
    ok('saves progress, nothing left unsent', await p1.evaluate(() => !progressDirty() && !progressInFlight));
    await p1.evaluate(() => document.getElementById('dashSignOutBtn').click());
    await p1.waitForFunction(() => !profile, null, { timeout: 10000 });
    ok('signs out', !(await p1.evaluate(async () => (await sb.auth.getSession()).data.session)));
    await one.ctx.close();
    const two = await C.openPage(b, { dir: C.DEPLOY }), p2 = two.page;
    ok('second browser starts signed out', await p2.evaluate(() => !profile));
    await p2.evaluate(() => { openAuthModal(); setAuthMode('signin'); });
    await p2.locator('#authEmail').fill(acc.email); await p2.locator('#authPassword').fill(acc.password);
    await p2.locator('#authCreateBtn').click();
    await p2.waitForFunction(() => !!profile && !!progress && !accountPending.progress && document.getElementById('authModalOverlay').style.display === 'none', null, { timeout: 30000 });
    ok('signs in', true);
    const page = pick(await p2.evaluate(() => progress)), api = pick(await p2.evaluate(() => apiFetch('/me/progress').then(objSnakeToCamel)));
    ok('the page has the saved progress', same(page), JSON.stringify(page)); ok('the api has it too', same(api), JSON.stringify(api));
    ok('no page errors', !one.errors.length && !two.errors.length, [...one.errors, ...two.errors].slice(0, 3).join(' | '));
  } catch (e) { ok('ran to the end', false, String(e).split('\n')[0].slice(0, 200)); }
  finally { await b.close(); console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exitCode = bad ? 1 : 0; C.cleanup(); }
})();
