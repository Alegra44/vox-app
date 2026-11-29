// ME404 (design/reliability/ME404.md): how long "JWT issued at future" lasts on the linked project. N throwaway sign-ups
// through Supabase Auth (no page), each followed at once by GET /me and GET /me/progress through the api; on a failure,
// the read is repeated every 250 ms until it answers 200 (at most 60 s), and the time is logged. Accounts deleted at exit.
// Usage: node scripts/me404/duration.js [rounds=60] [gap seconds=10]
require('../runguard').auto();
const { track, cleanup } = require('../choir-verify/testAccounts');
const URL_ = 'https://ccharikhpeqtzpobarxi.supabase.co', KEY = 'sb_publishable_hHDLaxAN4e9Yxg1jCfq8NA_V5WuBBwn', API = URL_ + '/functions/v1/api';
const N = Number(process.argv[2]) || 60, GAP = (Number(process.argv[3]) || 10) * 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (p, tok) => { const r = await fetch(API + p, { headers: { apikey: KEY, Authorization: 'Bearer ' + tok } }); return { s: r.status, t: r.ok ? '' : (await r.text()).slice(0, 100) }; };
(async () => {
  let fails = 0; const lasted = [];
  try {
    for (let i = 1; i <= N; i++) {
      const t0 = Date.now(), email = track(`voxcoach-me404d-${Date.now()}@example.com`);
      const su = await (await fetch(URL_ + '/auth/v1/signup', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'Du-' + Math.random().toString(36).slice(2) + '!x9' }) })).json();
      if (!su.access_token) { console.log(`  ? round ${i}: sign-up gave no session: ${JSON.stringify(su).slice(0, 120)}`); continue; }
      const tSign = Date.now(), tok = su.access_token;
      const [me, pr] = await Promise.all([get('/me', tok), get('/me/progress', tok)]);
      let line = `round ${String(i).padStart(2)}  /me ${me.s}${me.t ? ' ' + me.t : ''}  /me/progress ${pr.s}${pr.t ? ' ' + pr.t : ''}`;
      if (me.s !== 200 || pr.s !== 200) {
        fails++;
        const which = me.s !== 200 ? '/me' : '/me/progress';
        let ok = false; while (Date.now() - tSign < 60000) { await sleep(250); const x = await get(which, tok); if (x.s === 200) { ok = true; break; } }
        const d = Date.now() - tSign; lasted.push(d); line += `  → ${which} ${ok ? '200 after ' + d + ' ms' : 'still failing after 60 s'}`;
      }
      console.log(`  ${me.s === 200 && pr.s === 200 ? '✓' : '✗'} ${line}`);
      if (i < N) await sleep(Math.max(0, GAP - (Date.now() - t0)));
    }
  } finally { cleanup(); }
  console.log(`\nDURATION: ${fails}/${N} sign-ups with a read failing at once; lasted ${lasted.join(', ') || '-'} ms`);
})().catch(e => { console.error(e); process.exit(1); });
