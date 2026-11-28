// ME404 (design/reliability/ME404.md): the cause, made to happen on demand on the LOCAL stack. A throwaway local user
// signs up; its token is signed again with the local stack's JWT secret (read from `supabase status`, never stored),
// (HS256, the stack's legacy secret, which it still accepts) with iat moved S seconds into the future: a token as the auth server issues it when its clock is ahead of the
// database API's (PostgREST's). Then GET/PATCH through the api, and the same reads straight from PostgREST.
// Checks (with the fix): +2 s and +31/+33 s answer 200 on every call; +45 s, past the fix's 7.75 s of waits, still gets
// GET /me 404 (the bound). Before the fix (2026-11-29, the same stack): +31 s and +45 s GET /me 404 at once.
// Usage: node scripts/me404/skewprobe.js [seconds ahead…]   (default 2 31 33 45)
const { execFileSync } = require('child_process'), crypto = require('crypto');
const st = JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/^[^{]*/, ''));
const URL_ = st.API_URL, KEY = st.ANON_KEY, SECRET = st.JWT_SECRET, API = URL_ + '/functions/v1/api';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const resign = (tok, dIat) => { const [h, p] = tok.split('.').slice(0, 2).map(x => JSON.parse(Buffer.from(x, 'base64url').toString()));
  h.alg = 'HS256'; delete h.kid; p.iat = Math.floor(Date.now() / 1000) + dIat;
  const body = b64(h) + '.' + b64(p); return body + '.' + crypto.createHmac('sha256', SECRET).update(body).digest('base64url'); };
let pass = 0, fail = 0;
const want = (label, got, ok) => { console.log(`  ${ok ? '✓' : '✗'} ${label}: ${got}`); ok ? pass++ : fail++; };
const call = async (url, tok, method = 'GET', body) => { const t0 = Date.now(); const r = await fetch(url, { method, headers: { apikey: KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  return `${r.status} in ${Date.now() - t0} ms ${(await r.text()).slice(0, 90)}`; };
(async () => {
  const email = `voxcoach-me404probe-${Date.now()}@example.com`;
  const su = await (await fetch(URL_ + '/auth/v1/signup', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'Pr-' + Date.now() + '!x' }) })).json();
  if (!su.access_token) throw new Error('signup: ' + JSON.stringify(su).slice(0, 200));
  const uid = su.user.id;
  try {
    console.log(`signed up ${email}`);
    console.log(`  iat now      GET /me: ${await call(API + '/me', su.access_token)}`);
    for (const s of (process.argv.slice(2).length ? process.argv.slice(2) : ['2', '31', '33', '45']).map(Number)) {
      const t = resign(su.access_token, s);
      const g = await call(API + '/me', t), gp = await call(API + '/me/progress', t), pp = await call(API + '/me/progress', t, 'PATCH', { xp: 1 });
      if (s <= 40) { for (const [l, x] of [['GET /me', g], ['GET /me/progress', gp], ['PATCH /me/progress', pp]]) want(`iat +${s}s ${l}`, x, x.startsWith('200 ')); }
      else want(`iat +${s}s GET /me (past the window: still refused)`, g, g.startsWith('404 ') && /issued at future/.test(g));
    }
  } finally {
    execFileSync('npx', ['supabase', 'db', 'query', '--local', `delete from auth.users where id = '${uid}'`], { stdio: 'ignore' });
    console.log(`deleted ${email}`);
  }
  console.log(`\nSKEWPROBE: ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
