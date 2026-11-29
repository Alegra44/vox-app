#!/bin/bash
# Release K's checks (design/reliability/RELEASE_K.md) on the LOCAL stack (VOX_BACKEND=local, scripts/localBackend.js)
# through its slow, shuffled proxy (kapi goes straight to the stack: it stops and starts its auth server); the stack
# serves this checkout's supabase/functions (K's api). Under the run lock, AC power only,
# each step under its own time limit. Logs: scripts/release-k/logs/checksK-<stamp>/.
# Usage: bash scripts/release-k/checksK.sh [step …]   (no steps: all)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "checksK $*" --limit-min 0 -- bash "$PWD/scripts/release-k/checksK.sh" "$@"
export VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js"
unset DV_URL
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/release-k/logs/checksK-$STAMP; mkdir -p "$OUT"
STEPS=(
  "kapi|8|NODE_OPTIONS= node scripts/release-k/kapi.js"
  "kcheck|40|node scripts/release-k/kcheck.js"
  "kshots|10|node scripts/release-k/kshots.js $OUT/shots"
  "signupcommon|10|node scripts/me404/signupcommon.js 10"
  "onboard|6|node scripts/design-verify/onboard.js --out $OUT/onboard"
  "bootcheck|6|node scripts/design-verify/bootcheck.js"
  "home|10|node scripts/design-verify/home.js"
  "youstates|8|node scripts/design-verify/youstates.js"
  "house|150|node scripts/design-verify/house.js"
)
want=" $* "
for s in "${STEPS[@]}"; do
  IFS='|' read -r name mins cmd <<< "$s"
  [ -n "$*" ] && [[ "$want" != *" $name "* ]] && continue
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  t0=$(date +%s); echo "$(date +%T) start $name" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- bash -c "$cmd" > "$OUT/$name.log" 2>&1; code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date +%T) done  $name $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
done
echo "$(date +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
