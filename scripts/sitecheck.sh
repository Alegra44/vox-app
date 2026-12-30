#!/bin/bash
# Is the production page up, and is it VoxCoach's? (HANDOFF.md, "Site check"; the daily keep-alive job runs it)
# One GET of PROD_URL (or $1). Passes only on a 200 from that address itself (a redirect fails) whose body is the whole
# app page: its title, its backend's address (the one in deploy/index.html) and the closing </html>. A host's error,
# login or parking page fails even when it answers 200. A dropped connection or a 5xx is tried again twice, 20 s apart
# (SITECHECK_DELAY), so one blip sends no email. Prints one line. Exit 0 up, 1 not.
# Usage: bash scripts/sitecheck.sh [url]
cd "$(dirname "$0")/.."
URL=${1:-$(cat PROD_URL)}
BACKEND=$(grep -o "SUPABASE_URL = '[^']*'" deploy/index.html | head -1)
[ -n "$URL" ] && [ -n "$BACKEND" ] || { echo "sitecheck: PROD_URL or SUPABASE_URL in deploy/index.html not found"; exit 1; }
BODY=$(mktemp); trap 'rm -f "$BODY"' EXIT
for try in 1 2 3; do
  CODE=$(curl -s --compressed -o "$BODY" -w '%{http_code}' -m 30 "$URL"); rc=$?
  [ $rc = 0 ] && [[ $CODE != 5* ]] && break
  [ $try -lt 3 ] && sleep "${SITECHECK_DELAY:-20}"
done
[ $rc = 0 ] || { echo "sitecheck FAIL: $URL gave no complete answer (curl exit $rc)"; exit 1; }
[ "$CODE" = 200 ] || { echo "sitecheck FAIL: $URL answered HTTP $CODE"; exit 1; }
for want in '<title>VoxCoach</title>' "$BACKEND" '</html>'; do
  grep -qF -- "$want" "$BODY" || { echo "sitecheck FAIL: $URL answered 200 but it is not VoxCoach's page (no $want)"; exit 1; }
done
echo "sitecheck OK: $URL HTTP 200, VoxCoach's page"
