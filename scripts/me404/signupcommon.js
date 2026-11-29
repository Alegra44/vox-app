// ME404 (design/reliability/ME404.md): the checks' own sign-up (common.js signUp) N times on fresh pages, the LOCAL stack
// through the slow proxy, or the deployed site (DV_URL=https://…): each must end signed in (profile and progress loaded,
// the modal closed) within its 30 s. Accounts deleted at exit.
// Usage: VOX_BACKEND=local | DV_URL=https://… node scripts/me404/signupcommon.js [N=10]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local' && !/^https:\/\//.test(process.env.DV_URL || '')) { console.error('signupcommon.js: VOX_BACKEND=local, or DV_URL=<the deployed site>'); process.exit(2); }
const C = require('../design-verify/common');
const N = Number(process.argv[2]) || 10; let pass = 0, fail = 0;
(async () => {
  const b = await C.chromium.launch();
  try {
    for (let i = 1; i <= N; i++) {
      const { ctx, page } = await C.openPage(b); const t0 = Date.now();
      try { await C.signUp(page, 'me404c', 'Common Signup'); const ok = await page.evaluate(() => !!profile && !!profile.id && !!progress);
        console.log(`  ${ok ? '✓' : '✗'} sign-up ${i}: signed in, ${Date.now() - t0} ms`); ok ? pass++ : fail++; }
      catch (e) { console.log(`  ✗ sign-up ${i}: ${String(e.message || e).split('\n')[0]}`); fail++; }
      await ctx.close();
    }
  } finally { await b.close(); C.cleanup(); }
  console.log(`\nSIGNUPCOMMON: ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
