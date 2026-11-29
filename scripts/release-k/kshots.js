// Release K (design/reliability/RELEASE_K.md): the notice "Couldn't load your account. Retry", right after sign-up with
// every GET /me answered 503, at 390×844, Light and Dark (English), and the same in French, Spanish and Turkish (Light).
// Then the account loads (the 503s stop) and a last screenshot shows the notice gone. LOCAL stack (VOX_BACKEND=local).
// Accounts deleted at exit. Usage: VOX_BACKEND=local node scripts/release-k/kshots.js <out dir>
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local') { console.error('kshots.js: VOX_BACKEND=local only'); process.exit(2); }
const fs = require('fs'), path = require('path');
const C = require('../design-verify/common'), { track } = require('../choir-verify/testAccounts');
const OUT = process.argv[2] || path.join(__dirname, 'out', 'shots'); fs.mkdirSync(OUT, { recursive: true });
const SETS = [['light', 'en'], ['dark', 'en'], ['light', 'fr'], ['light', 'es'], ['light', 'tr']];
let fail = 0;
(async () => {
  const b = await C.chromium.launch();
  try {
    for (const [theme, lang] of SETS) {
      let hold = true;
      const { ctx, page } = await C.openPage(b, { theme, lang, prepare: c => c.route(/\/functions\/v1\/api\/me(\?.*)?$/, r =>
        hold && r.request().method() === 'GET' ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"kshots: 503"}' }) : r.continue()) });
      try {
        const email = track(`voxcoach-kshot-${Date.now()}@example.com`), password = 'Ks-' + Math.random().toString(36).slice(2) + '!x9';
        await page.evaluate(() => { openAuthModal(); setAuthMode('signup'); });
        await page.locator('#authName').fill('New Singer'); await page.locator('#authEmail').fill(email); await page.locator('#authPassword').fill(password);
        await page.locator('#authCreateBtn').click();
        await page.waitForFunction(() => !document.getElementById('accountLoadNotice').hidden && document.getElementById('authModalOverlay').style.display === 'none', null, { timeout: 30000 });
        await C.sleep(1200);
        const f = path.join(OUT, `notice-390-${theme}-${lang}.png`);
        await page.screenshot({ path: f });
        const s = await page.evaluate(() => ({ text: document.getElementById('accountLoadNotice').innerText.replace(/\s+/g, ' '), signedIn: !!profile,
          box: (r => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }))(document.getElementById('accountLoadNotice').getBoundingClientRect()) }));
        console.log(`  ${theme} ${lang}: ${path.basename(f)}  "${s.text}"  signed in: ${s.signedIn}  ${JSON.stringify(s.box)}`);
        if (!s.signedIn) fail++;
        if (theme === 'light' && lang === 'en' || theme === 'dark') {
          hold = false;
          await page.waitForFunction(() => !accountIsPending(), null, { timeout: 90000 }); await C.sleep(800);
          await page.evaluate(() => { const o = document.getElementById('onboardingOverlay'); if (o) o.style.display = 'none'; });
          await page.screenshot({ path: path.join(OUT, `loaded-390-${theme}-${lang}.png`) });
          console.log(`  ${theme} ${lang}: loaded-390-${theme}-${lang}.png (the account loaded, the notice gone)`);
        }
      } finally { await ctx.close(); }
    }
  } finally { await b.close(); C.cleanup(); }
  console.log(`\nKSHOTS: ${fail ? 'FAIL' : 'PASS'} out: ${OUT}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
