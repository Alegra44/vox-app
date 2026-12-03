// Release M, part 3 (design/reliability/RELEASE_M.md): the switch-day reads in parallel. On the LOCAL stack through the
// slow proxy (scripts/localBackend.js; its hold() holds one GET /me/vocal-load?day=… each time it's armed).
// A fresh account on an IST device (Asia/Kolkata) is on its switch day until its first save (vlSwitchKey: today's key and
// the UTC date of local midnight, the day before), so vlFetchDay(today) reads two keys. Measured on the page:
//   wait     both reads held 2 s each: the time vlFetchDay takes (serial ≈ 4 s + the proxy, parallel ≈ 2 s + the proxy)
//            and its result, next to an unheld read's (the same)
//   other    the other key's read fails: no throw, the load is today's share only (as before)
//   today    today's read fails: vlFetchDay throws (as before)
// Usage: VOX_BACKEND=local NODE_OPTIONS=--require=scripts/localBackend.js node scripts/release-m/switchwait.js [--base <ref>]
const C = require('../design-verify/common');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const BASE = arg('--base');
if (typeof global.__voxHold !== 'function') { console.error('needs the local stack with the slow proxy (VOX_BACKEND=local)'); process.exit(2); }
const READ = /\/me\/vocal-load\?day=/;
let pass = 0, fail = 0;
const check = (label, ok, detail = '') => { ok ? pass++ : fail++; console.log(`  ${ok ? '✓' : '✗'} ${label}${detail ? ': ' + detail : ''}`); };

(async () => {
  const dir = C.buildDir(BASE);
  console.log(`switch-day reads on ${BASE || 'the working copy'}`);
  const b = await C.chromium.launch();
  try {
    const { page } = await C.openPage(b, { theme: 'light', dir, timezoneId: 'Asia/Kolkata' });
    await C.signUp(page, 'dvsw'); await C.clearOverlays(page); await C.sleep(3000);
    const sw = await page.evaluate(() => { const d = todayStr(); return { day: d, sw: vlSwitchKey(d), basis: progress && progress.dayBasis }; });
    console.log(`  today ${sw.day}, dayBasis ${sw.basis}, switch key ${JSON.stringify(sw.sw)}`);
    check('the account is on its switch day with a second key to read', !!(sw.sw && sw.sw.other));
    const timed = () => page.evaluate(async () => { const t0 = performance.now(); const st = await vlFetchDay(todayStr()); return { ms: Math.round(performance.now() - t0), load: st.load, sessions: (st.sessions || []).length }; });
    const plain = []; for (let i = 0; i < 3; i++) plain.push(await timed());
    const held = [];
    for (let i = 0; i < 3; i++) {
      const h1 = global.__voxHold(READ, 2000), h2 = global.__voxHold(READ, 2000);
      held.push(await timed()); await Promise.all([h1, h2]);
    }
    const med = xs => xs.map(x => x.ms).sort((a, b) => a - b)[1];
    console.log(`  unheld: ${plain.map(x => x.ms + ' ms').join(', ')}; both reads held 2 s: ${held.map(x => x.ms + ' ms').join(', ')}`);
    console.log(`RESULT wait_ms ${med(held)} unheld_ms ${med(plain)}`);
    check('the same result held as unheld', held.every(x => x.load === plain[0].load && x.sessions === plain[0].sessions), `load ${plain[0].load}, sessions ${plain[0].sessions}`);
    // the two error paths: vlFetchState wrapped in the page (the same function on both builds)
    const errs = await page.evaluate(async () => {
      const f = vlFetchState, today = todayStr(), out = {};
      try {
        window.vlFetchState = (day, since) => day === today ? f(day, since) : Promise.reject(new Error('other key down'));
        try { const st = await vlFetchDay(today); out.other = { threw: false, load: st.load }; } catch (e) { out.other = { threw: true }; }
        window.vlFetchState = (day, since) => day === today ? Promise.reject(new Error('today down')) : f(day, since);
        try { await vlFetchDay(today); out.today = { threw: false }; } catch (e) { out.today = { threw: true, msg: e.message }; }
      } finally { window.vlFetchState = f; }
      return out;
    });
    check('the other key failing: no throw, the load is today\'s share', !errs.other.threw && errs.other.load === plain[0].load, JSON.stringify(errs.other));
    check('today\'s key failing: the read fails', errs.today.threw, JSON.stringify(errs.today));
  } finally { await b.close(); await C.cleanup(); }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(async e => { console.error(e); try { await C.cleanup(); } catch (_) {} process.exit(2); });
