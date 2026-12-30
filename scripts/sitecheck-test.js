// sitecheck.sh against a local server that plays each case: only VoxCoach's whole page on a 200 may pass.
// Usage: node scripts/sitecheck-test.js
const http = require('http'), fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const page = fs.readFileSync(path.join(__dirname, '../deploy/index.html'), 'utf8');
let flaky = 0;
const CASES = {
  ok: [0, r => r.end(page)],
  'one 503, then the page': [0, r => { if (!flaky++) { r.statusCode = 503; r.end('busy'); } else r.end(page); }],
  '402 (the outage of 2026-12-28)': [1, r => { r.statusCode = 402; r.end('Payment required\nDEPLOYMENT_DISABLED'); }],
  'the page itself, but on a 402': [1, r => { r.statusCode = 402; r.end(page); }],
  "a host's error page on a 200": [1, r => r.end('<!doctype html><html><title>Deployment paused</title></html>')],
  'an error page naming VoxCoach on a 200': [1, r => r.end('<!doctype html><html><title>VoxCoach</title>paused</html>')],
  'an empty 200': [1, r => r.end()],
  'half the page': [1, r => r.end(page.slice(0, page.length >> 1))],
  'a redirect to the page': [1, r => { r.writeHead(302, { location: '/0' }); r.end(); }],
  '500 every time': [1, r => { r.statusCode = 500; r.end(page); }],
  'the connection dropped': [1, r => r.destroy()],
};
const names = Object.keys(CASES);
const server = http.createServer((q, r) => { const c = CASES[names[+q.url.slice(1)]]; c ? c[1](r) : (r.statusCode = 404, r.end()); });
const run = url => new Promise(done => execFile('bash', [path.join(__dirname, 'sitecheck.sh'), url],
  { env: { ...process.env, SITECHECK_DELAY: '0' } }, (e, out) => done([e ? e.code : 0, out.trim()])));
server.listen(0, '127.0.0.1', async () => {
  const at = `http://127.0.0.1:${server.address().port}/`; let bad = 0;
  for (const [i, n] of names.entries()) {
    const [code, out] = await run(at + i), ok = code === CASES[n][0]; bad += !ok;
    console.log(`${ok ? '✓' : '✗'} ${n}: exit ${code} · ${out}`);
  }
  server.closeAllConnections();
  const [code, out] = await new Promise(d => server.close(() => run(at + 0).then(d))); bad += code !== 1;
  console.log(`${code === 1 ? '✓' : '✗'} nothing listening: exit ${code} · ${out}`);
  console.log(`== ${names.length + 1 - bad} pass, ${bad} fail`); process.exit(bad ? 1 : 0);
});
