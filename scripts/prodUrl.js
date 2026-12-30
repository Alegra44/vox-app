// The production page's address, from the PROD_URL file at the repo root (one line, ending in /): the only place it is
// written. Shell scripts read the same file: $(cat PROD_URL) from the root. A move to another host changes that file only.
const url = require('fs').readFileSync(require('path').join(__dirname, '../PROD_URL'), 'utf8').trim();
if (!/^https:\/\/[^/\s]+\/$/.test(url)) throw new Error(`PROD_URL must be one https address ending in /, not "${url}"`);
module.exports = url;
