// Release K (design/reliability/RELEASE_K.md): the api's statuses for GET /me and GET /me/progress, on the LOCAL stack
// (straight to it, as skewprobe.js). One throwaway local user.
//   a valid sign-in                          200 both
//   no Authorization, a garbage token        401 both (the auth gate)
//   an expired token                         401 both
//   iat +31 s (the clock skew, ME404)        200 (fetchSkewRetry)
//   iat +45 s (past fetchSkewRetry's window) 503 "JWT issued at future" (was 404): the page keeps the person signed in
//   select on the table revoked              503 with PostgREST's text (a database-side failure; was 404)
//   the auth server stopped                  503 (was 401: the person was sent to sign-in)
//   the progress row deleted                 GET /me/progress 404; GET /me still 200
//   the profile row deleted                  GET /me 404
// Every change to the stack is undone in a finally (the grant given back, the auth container started, the user deleted).
// Usage: node scripts/release-k/kapi.js
const { execFileSync } = require('child_process'), crypto = require('crypto');
const st = JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/^[^{]*/, ''));
const URL_ = st.API_URL, KEY = st.ANON_KEY, SECRET = st.JWT_SECRET, API = URL_ + '/functions/v1/api';
if (!/127\.0\.0\.1|localhost/.test(URL_)) { console.error('kapi.js: the local stack only'); process.exit(2); }
const sql = q => q.split(';').map(x => x.trim()).filter(Boolean).forEach(x => execFileSync('npx', ['supabase', 'db', 'query', '--local', x], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); // one statement a call
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const resign = (tok, f) => { const [h, p] = tok.split('.').slice(0, 2).map(x => JSON.parse(Buffer.from(x, 'base64url').toString()));
  h.alg = 'HS256'; delete h.kid; f(p);
  const body = b64(h) + '.' + b64(p); return body + '.' + crypto.createHmac('sha256', SECRET).update(body).digest('base64url'); };
const now = () => Math.floor(Date.now() / 1000);
let pass = 0, fail = 0;
const call = async (path, tok) => { const t0 = Date.now(); const h = { apikey: KEY }; if (tok) h.Authorization = 'Bearer ' + tok;
  try { const r = await fetch(API + path, { headers: h }); return { status: r.status, ms: Date.now() - t0, text: (await r.text()).slice(0, 100) }; }
  catch (e) { return { status: 0, ms: Date.now() - t0, text: String(e.message) }; } };
async function want(label, path, tok, status, re) {
  const r = await call(path, tok), ok = r.status === status && (!re || re.test(r.text));
  console.log(`  ${ok ? '✓' : '✗'} ${(label + ': GET ' + path).padEnd(62)} ${r.status} (want ${status}) in ${r.ms} ms ${r.text}`); ok ? pass++ : fail++;
}
const authContainer = () => execFileSync('docker', ['ps', '-a', '--format', '{{.Names}}'], { encoding: 'utf8' }).split('\n').find(n => /^supabase_auth_/.test(n));

(async () => {
  const email = `voxcoach-kapi-${Date.now()}@example.com`;
  const su = await (await fetch(URL_ + '/auth/v1/signup', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'Ka-' + Date.now() + '!x', data: { name: 'K Api' } }) })).json();
  if (!su.access_token) throw new Error('signup: ' + JSON.stringify(su).slice(0, 200));
  const uid = su.user.id, tok = su.access_token; let revoked = false, stopped = null;
  try {
    console.log(`signed up ${email}`);
    for (const p of ['/me', '/me/progress']) {
      await want('valid', p, tok, 200);
      await want('no Authorization', p, null, 401);
      await want('garbage token', p, 'abc.def.ghi', 401);
      await want('expired token', p, resign(tok, x => { x.iat = now() - 7200; x.exp = now() - 3600; }), 401);
      await want('iat +31 s', p, resign(tok, x => { x.iat = now() + 31; }), 200);
      await want('iat +45 s (past the retries)', p, resign(tok, x => { x.iat = now() + 45; }), 503, /issued at future/);
    }
    sql('revoke select on public.users from authenticated; revoke select on public.user_progress from authenticated'); revoked = true;
    for (const p of ['/me', '/me/progress']) await want('select revoked (database-side failure)', p, tok, 503, /permission denied/);
    sql('grant select on public.users to authenticated; grant select on public.user_progress to authenticated'); revoked = false;
    await want('select given back', '/me', tok, 200);
    stopped = authContainer();
    if (stopped) {
      execFileSync('docker', ['stop', stopped], { stdio: 'ignore' });
      for (const p of ['/me', '/me/progress']) await want('the auth server stopped', p, tok, 503);
      execFileSync('docker', ['start', stopped], { stdio: 'ignore' }); stopped = null;
      for (let i = 0; i < 30; i++) { const r = await call('/me', tok); if (r.status === 200) break; await new Promise(r => setTimeout(r, 1000)); }
      await want('the auth server started again', '/me', tok, 200);
    } else { console.log('  ✗ the auth container: not found'); fail++; }
    sql(`delete from public.user_progress where user_id = '${uid}'`);
    await want('the progress row deleted', '/me/progress', tok, 404);
    await want('the progress row deleted', '/me', tok, 200);
    sql(`delete from public.users where id = '${uid}'`);
    await want('the profile row deleted', '/me', tok, 404);
  } finally {
    if (revoked) sql('grant select on public.users to authenticated; grant select on public.user_progress to authenticated');
    if (stopped) execFileSync('docker', ['start', stopped], { stdio: 'ignore' });
    sql(`delete from auth.users where id = '${uid}'`);
    console.log(`deleted ${email}`);
  }
  console.log(`\nKAPI: ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
