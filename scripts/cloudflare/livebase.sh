#!/bin/bash
# live.js against the same commit's files on a plain server on this Mac: the comparison side of the scores4b/live A/B, when a
# lost connection cut it short. Silent, under the run lock. Usage: bash scripts/cloudflare/livebase.sh <out dir>   (REF=, default master)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "live, plain server" --limit-min 0 -- bash "$PWD/scripts/cloudflare/livebase.sh" "$@"
OUT=${1:?out dir}; REF=$(git rev-parse "${REF:-master}"); TMP=$(mktemp -d); trap 'kill $SRV 2>/dev/null; rm -rf "$TMP"' EXIT
bash scripts/cloudflare/stage.sh "$REF" "$TMP/site" > /dev/null || exit 1
lsof -ti tcp:8789 -sTCP:LISTEN > /dev/null && { echo "port 8789 is taken"; exit 2; }
python3 -m http.server 8789 --bind 127.0.0.1 -d "$TMP/site" > /dev/null 2>&1 & SRV=$!; sleep 1
AB_INNER=1 ONLY=live PAUSE_S=0 PROD_SITE=http://localhost:8789/ SCORES_BASE=$REF PROD_OUT=$OUT bash scripts/design-verify/prod.sh "$OUT/shots"
cat "$OUT/progress.txt"; grep -E '✗|GATE' "$OUT/live.log"
