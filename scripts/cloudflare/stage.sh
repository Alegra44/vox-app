#!/bin/bash
# Writes what is uploaded to Cloudflare Pages into a new folder: the files git tracks in deploy/ at a commit, unchanged, and
# nothing else. Never the folder on this Mac: it holds .env.local (a Vercel token) and .vercel/, which Wrangler would
# publish (HANDOFF.md, "Moving the front end to Cloudflare Pages"). Refuses a file whose name isn't on the list below.
# Usage: bash scripts/cloudflare/stage.sh <commit> <new folder>
set -euo pipefail
cd "$(dirname "$0")/../.."
REF=$1 OUT=$2
ALLOWED=" index.html vocal-load.js vocal-load-store.js _headers _redirects 404.html "
[ -e "$OUT" ] && { echo "stage: $OUT already exists"; exit 1; }
mkdir -p "$OUT"
git archive "$REF" deploy | tar -x -C "$OUT" --strip-components 1
rm -f "$OUT/.gitignore" # tracked, but not part of the site
for f in $(cd "$OUT" && find . -mindepth 1 | sed 's#^\./##'); do
  case "$ALLOWED" in *" $f "*) ;; *) echo "stage: $f is not on the upload list (stage.sh, ALLOWED): stopped"; exit 1;; esac
done
[ -f "$OUT/index.html" ] || { echo "stage: no index.html at $REF"; exit 1; }
(cd "$OUT" && ls -l | awk 'NR>1{print "  " $9, $5}')
