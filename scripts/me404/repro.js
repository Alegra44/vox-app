// ME404 (design/reliability/ME404.md): GET /me answering 404 right after sign-up. N throwaway sign-ups through the page,
// spaced out, each on a fresh page. For each: every /api/me… answer (status, the error body, ms after the sign-up's
// answer), the new token's iat against the server's Date header, whether the page ends signed in, and, when /me fails,
// a screenshot of what the user sees 8 s later. Accounts deleted at exit (testAccounts.js).
// The deployed site (DV_URL=https://…), or the local stack (VOX_BACKEND=local, through the slow proxy); never production
// from a local build.
// Usage: [DV_URL=https://…] node scripts/me404/repro.js [rounds=30] [gap seconds=60] [out dir]
require('../runguard').auto();
if (process.env.VOX_BACKEND !== 'local' && !/^https:\/\//.test(process.env.DV_URL || '')) { console.error('repro.js: VOX_BACKEND=local, or DV_URL=<the deployed site>'); process.exit(2); }
const fs = require('fs'), path = require('path');
const C = require('../design-verify/common'), { track } = require('../choir-verify/testAccounts');
const N = Number(process.argv[2]) || 30, GAP = (Number(process.argv[3]) || 60) * 1000;
const OUT = process.argv[4] || path.join(__dirname, 'out', (process.env.DV_URL ? 'prod-' : 'local-') + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19));
fs.mkdirSync(OUT, { recursive: true });
const rows = [];
const jwtIat = t => { try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).iat; } catch { return null; } };

(async () => {
  const b = await C.chromium.launch();
  try {
    for (let i = 1; i <= N; i++) {
      const t0 = Date.now();
      const { ctx, page } = await C.openPage(b);
      const ev = []; let signupAt = null, iat = null, srvDate = null;
      page.on('response', async r => {
        const u = r.url(), m = r.request().method(), at = Date.now();
        if (/\/auth\/v1\/signup/.test(u)) {
          signupAt = at; srvDate = r.headers()['date'] || null;
          try { const j = await r.json(); iat = j.access_token ? jwtIat(j.access_token) : null; } catch {}
          ev.push({ what: `${m} /auth/v1/signup`, status: r.status(), at }); return;
        }
        if (!/\/functions\/v1\/api\/me/.test(u)) return;
        const e = { what: `${m} ${new URL(u).pathname.replace(/^.*\/api/, '')}`, status: r.status(), at };
        if (r.status() >= 400) { try { e.body = (await r.text()).slice(0, 300); } catch {} }
        ev.push(e);
      });
      const email = `voxcoach-me404-${Date.now()}@example.com`; track(email);
      const password = 'ME-' + Math.random().toString(36).slice(2) + '!x9';
      await page.evaluate(() => { openAuthModal(); setAuthMode('signup'); });
      await page.locator('#authName').fill('Me Four Oh Four');
      await page.locator('#authEmail').fill(email); await page.locator('#authPassword').fill(password);
      const clickAt = Date.now();
      await page.locator('#authCreateBtn').click();
      let ok = true;
      try { await page.waitForFunction(() => !!profile && !!progress && document.getElementById('authModalOverlay').style.display === 'none', null, { timeout: 30000 }); }
      catch { ok = false; }
      const meFail = ev.filter(e => e.what === 'GET /me' && e.status >= 400);
      const r = { round: i, ok, email, signupMs: signupAt ? signupAt - clickAt : null,
        iatSkewS: iat && srvDate ? iat - Math.floor(new Date(srvDate).getTime() / 1000) : null,
        events: ev.map(e => ({ ...e, ms: signupAt ? e.at - signupAt : null, at: undefined })) };
      if (meFail.length || !ok) {
        await C.sleep(ok ? 8000 : 0);
        const shot = path.join(OUT, `round-${String(i).padStart(2, '0')}.png`);
        await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
        r.shot = path.basename(shot);
        r.page = await page.evaluate(() => ({ profile: !!profile, progress: !!progress,
          authOpen: document.getElementById('authModalOverlay').style.display !== 'none',
          authMsg: (document.getElementById('authError') || document.getElementById('authMessage') || {}).textContent || null,
          account: (document.getElementById('accountBar') || {}).innerText || null,
          active: [...document.querySelectorAll('.panel.active, .shell-section.active')].map(p => p.id) })).catch(e => ({ error: String(e) }));
      }
      rows.push(r);
      const me = r.events.filter(e => /^GET \/me$/.test(e.what)).map(e => `${e.status}@${e.ms}ms${e.body ? ' ' + e.body : ''}`).join(', ');
      console.log(`  ${ok && !meFail.length ? '✓' : '✗'} round ${String(i).padStart(2)}  signup ${r.signupMs} ms, iat skew ${r.iatSkewS} s  GET /me: ${me || 'none'}${r.shot ? '  → ' + r.shot : ''}`);
      fs.writeFileSync(path.join(OUT, 'rounds.json'), JSON.stringify(rows, null, 1));
      await ctx.close();
      if (i < N) await C.sleep(Math.max(0, GAP - (Date.now() - t0)));
    }
  } finally { await b.close(); C.cleanup(); }
  const bad = rows.filter(r => !r.ok || r.events.some(e => e.what === 'GET /me' && e.status >= 400));
  console.log(`\nME404 ${process.env.DV_URL || 'local'}: ${bad.length}/${rows.length} sign-ups with GET /me failing or not signed in in 30 s; rounds ${bad.map(r => r.round).join(', ') || '-'}`);
  console.log(`out: ${OUT}`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
