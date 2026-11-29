// Release K, deploy step a (design/reliability/RELEASE_K.md, "Review and deploy"): on PRODUCTION after K's api is
// deployed. One throwaway account (deleted however the run ends):
//   a good sign-in                                      GET /me and /me/progress 200
//   an expired sign-in: the account's session ended     401 (the auth server refuses it)
//   (sign-out with scope global), and its token with exp in the past (the signature no longer matches: refused alike)
// Usage: node scripts/release-k/apicheckK.js
require('../runguard').auto();
const fs = require('fs'), path = require('path');
const { track, cleanup } = require('../choir-verify/testAccounts');
const html = fs.readFileSync(path.join(__dirname, '../../deploy/index.html'), 'utf8');
const URL_ = html.match(/const SUPABASE_URL = '([^']+)'/)[1], KEY = html.match(/const SUPABASE_ANON_KEY = '([^']+)'/)[1], API = URL_ + '/functions/v1/api';
let pass = 0, fail = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function want(label, p, tok, status) {
  const t0 = Date.now(); const r = await fetch(API + p, { headers: { apikey: KEY, Authorization: 'Bearer ' + tok } });
  const text = (await r.text()).slice(0, 90), ok = r.status === status;
  console.log(`  ${ok ? '✓' : '✗'} ${(label + ': GET ' + p).padEnd(56)} ${r.status} (want ${status}) in ${Date.now() - t0} ms ${ok && status === 200 ? '' : text}`); ok ? pass++ : fail++;
}
(async () => {
  try {
    const email = track(`voxcoach-kprodapi-${Date.now()}@example.com`), password = 'KA-' + Math.random().toString(36).slice(2) + '!x9';
    let s;
    for (let i = 1; ; i++) {
      s = await (await fetch(`${URL_}/auth/v1/signup`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, data: { name: 'K Prod Api' } }) })).json();
      if (s.access_token || i >= 3) break; await sleep(3000);
    }
    if (!s.access_token) throw new Error('signup: ' + JSON.stringify(s).slice(0, 200));
    const tok = s.access_token;
    for (const p of ['/me', '/me/progress']) await want('a good sign-in', p, tok, 200);
    const [h, b, sig] = tok.split('.'); const pl = JSON.parse(Buffer.from(b, 'base64url').toString()); pl.exp = Math.floor(Date.now() / 1000) - 3600;
    const expired = h + '.' + Buffer.from(JSON.stringify(pl)).toString('base64url') + '.' + sig;
    for (const p of ['/me', '/me/progress']) await want('exp in the past', p, expired, 401);
    const so = await fetch(`${URL_}/auth/v1/logout?scope=global`, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + tok } });
    console.log(`  (signed out, scope global: ${so.status})`);
    for (const p of ['/me', '/me/progress']) await want('the session ended', p, tok, 401);
  } finally { await cleanup(); }
  console.log(`\nAPICHECKK: ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
