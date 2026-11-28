// Release J on production: sign-up through the page, J's site and H2's deployment alternating in the same run (the
// rollback rule's comparison for the sign-up that wasn't ready in 30 s: home-shots, navcheck, outoforder on
// 2026-11-28). Each round: a fresh page, a throwaway account signed up as the checks do (common.js signUp), the time
// until profile and progress are loaded, and every /api/me… answer's status. Accounts deleted at exit.
// Usage: node scripts/release-j/signupab.js [rounds]   (default 10 a side)
require('../runguard').auto();
const J = 'https://deploy-alegra1122.vercel.app/', H2 = 'https://deploy-d6ivu1hun-alegra1122.vercel.app/';
const C = require('../design-verify/common');
const N = Number(process.argv[2]) || 10;
const res = { J: [], H2: [] };
(async () => {
  const b = await C.chromium.launch();
  try {
    for (let i = 1; i <= N; i++) for (const [side, url] of [['J', J], ['H2', H2]]) {
      const { ctx, page } = await C.openPage(b, { dir: url });
      const api = []; page.on('response', r => { if (/\/functions\/v1\/api\/me/.test(r.url())) api.push(`${r.request().method()} ${new URL(r.url()).pathname.replace(/^.*\/api/, '')} ${r.status()}`); });
      const t0 = Date.now(); let ok = true, err = '';
      try { await C.signUp(page, 'jsignup', 'Signup AB'); } catch (e) { ok = false; err = String(e.message || e).split('\n')[0]; }
      const ms = Date.now() - t0;
      res[side].push({ ok, ms });
      console.log(`  ${ok ? '✓' : '✗'} round ${i} ${side.padEnd(2)} ${String(ms).padStart(6)} ms  ${api.join(', ')}${err ? '  — ' + err : ''}`);
      await ctx.close();
    }
  } finally { await b.close(); C.cleanup(); }
  for (const s of ['J', 'H2']) {
    const r = res[s], okd = r.filter(x => x.ok).map(x => x.ms).sort((a, b) => a - b);
    console.log(`${s}: ${okd.length}/${r.length} signed up; median ${okd[Math.floor(okd.length / 2)] || '-'} ms, max ${okd[okd.length - 1] || '-'} ms`);
  }
})().catch(e => { console.error(e); process.exit(1); });
