// ME404 (design/reliability/ME404.md): what a new user sees when GET /me fails right after sign-up. The 30 real sign-ups
// on production (repro.js) didn't hit it, so the page is given exactly what production answered when it did (the logs
// of 2026-11-18 and 11-22: 404 {"error":"JWT issued at future"}) for the first GET /me after sign-up; everything else
// is the real site and backend. Screenshots 8 s after sign-up and after a reload; the page's state with each.
// The deployed site (DV_URL=https://…), or the local stack (VOX_BACKEND=local). Accounts deleted at exit.
// Usage: DV_URL=https://… node scripts/me404/shot.js [out dir]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local' && !/^https:\/\//.test(process.env.DV_URL || '')) { console.error('shot.js: VOX_BACKEND=local, or DV_URL=<the deployed site>'); process.exit(2); }
const fs = require('fs'), path = require('path');
const C = require('../design-verify/common'), { track } = require('../choir-verify/testAccounts');
const OUT = process.argv[2] || path.join(__dirname, 'out', 'shot'); fs.mkdirSync(OUT, { recursive: true });
const state = page => page.evaluate(() => ({ profile: !!profile, progress: !!progress,
  authModal: document.getElementById('authModalOverlay').style.display !== 'none',
  onboarding: (() => { const o = document.getElementById('onboardingOverlay'); return !!o && getComputedStyle(o).display !== 'none'; })(),
  signInButton: (() => { const x = document.getElementById('dashSignInBtn'); return !!x && x.offsetParent !== null; })(),
  text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400) }));
(async () => {
  const b = await C.chromium.launch();
  try {
    let armed = false, served = 0;
    const { ctx, page } = await C.openPage(b, { prepare: c => c.route(/\/functions\/v1\/api\/me(\?.*)?$/, r => {
      if (armed && r.request().method() === 'GET' && !served) { served++; return r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"JWT issued at future"}' }); }
      return r.continue();
    }) });
    const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text().split('\n')[0]); });
    const email = track(`voxcoach-me404shot-${Date.now()}@example.com`), password = 'Sh-' + Math.random().toString(36).slice(2) + '!x9';
    await page.evaluate(() => { openAuthModal(); setAuthMode('signup'); });
    await page.locator('#authName').fill('New Singer');
    await page.locator('#authEmail').fill(email); await page.locator('#authPassword').fill(password);
    await page.screenshot({ path: path.join(OUT, '0-signup-form.png') });
    armed = true;
    await page.locator('#authCreateBtn').click();
    await C.sleep(8000);
    await page.screenshot({ path: path.join(OUT, '1-after-signup.png') });
    const s1 = await state(page);
    console.log(`after sign-up (GET /me answered 404 "JWT issued at future" ${served}×): ${JSON.stringify(s1)}`);
    console.log(`console errors: ${JSON.stringify(errs)}`);
    await page.reload({ waitUntil: 'load' }); await C.sleep(6000);
    await page.screenshot({ path: path.join(OUT, '2-after-reload.png') });
    console.log(`after a reload: ${JSON.stringify(await state(page))}`);
    await ctx.close();
  } finally { await b.close(); C.cleanup(); }
  console.log(`out: ${OUT}`);
})().catch(e => { console.error(e); process.exit(1); });
