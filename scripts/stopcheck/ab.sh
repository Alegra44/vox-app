#!/bin/bash
# STOPCHECK (design/reliability/STOPCHECK.md): stopcheck.js on production, K's deployment and J's alternating, N times
# each (default 10), in one session. Under the run lock, on AC power only, each run under a 21 min limit (normally 18).
# SITES="name=url …" replaces the pair; name=<git ref> serves that ref's deploy/ from localhost against the production
# backend (stopcheck --base), so two builds run from the same origin. Logs: scripts/stopcheck/logs/<TAG>-<stamp>/.
# Usage: bash scripts/stopcheck/ab.sh [N]
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "stopcheck ab $*" --limit-min 0 -- bash "$PWD/scripts/stopcheck/ab.sh" "$@"
unset VOX_BACKEND NODE_OPTIONS
N=${1:-10}
SITES=${SITES:-"K=https://deploy-alegra1122.vercel.app/ J=https://deploy-dbil9qftj-alegra1122.vercel.app/"}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/stopcheck/logs/${TAG:-ab}-$STAMP; mkdir -p "$OUT"
for i in $(seq 1 "$N"); do
  for s in $SITES; do
    name=${s%%=*}; url=${s#*=}
    while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
    t0=$(date +%s); echo "$(date -u +%T) start $name #$i ($url)" >> "$OUT/progress.txt"
    if [[ $url == http* ]]; then run=(env DV_URL="$url" node scripts/design-verify/stopcheck.js); else run=(node scripts/design-verify/stopcheck.js --base "$url"); fi
    node scripts/runguard.js run --name "stopcheck $name #$i" --limit-min 21 -- "${run[@]}" > "$OUT/$name-$i.log" 2>&1; code=$?
    [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
    echo "$(date -u +%T) done  $name #$i $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
  done
done
echo "$(date -u +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
