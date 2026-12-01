#!/bin/bash
# Release L's checks (design/reliability/RELEASE_L.md), on the LOCAL stack through the slow proxy, under the run lock and
# caffeinate, on AC power only, each run under its own limit. Logs: scripts/release-l/logs/<step>-<stamp>/.
#   yc     part 1: ycprobe.js --cases on master (--base master) and on the working copy
#   vl     part 2: scripts/vl-read-limit/vlcheck.js (a, b, c) on master and on the working copy
#   <any other step is added below as the run grows>
# Usage: bash scripts/release-l/lcheck.sh <step> [tag]
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "release L $*" --limit-min 0 -- bash "$PWD/scripts/release-l/lcheck.sh" "$@"
STEP=$1; STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/release-l/logs/$STEP${2:+-$2}-$STAMP; mkdir -p "$OUT"
LOCALENV=(env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" DV_URL=)
one() { # name limit-min cmd…
  local name=$1 mins=$2; shift 2
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  local t0=$(date +%s); echo "$(date -u +%T) start $name" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- "$@" > "$OUT/$name.log" 2>&1; local code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date -u +%T) done  $name $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
}
case $STEP in
  yc) one yc-master 15 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases --base master
      one yc-branch 15 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases ;;
  vl) one vl-branch 16 "${LOCALENV[@]}" node scripts/vl-read-limit/vlcheck.js a b c c2
      one vl-master-a 8 "${LOCALENV[@]}" node scripts/vl-read-limit/vlcheck.js a --base master ;;
  *) echo "unknown step $STEP"; exit 2 ;;
esac
echo "$(date -u +%T) all done" >> "$OUT/progress.txt"
