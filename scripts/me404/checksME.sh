#!/bin/bash
# ME404's checks (design/reliability/ME404.md) on the LOCAL stack (VOX_BACKEND=local, scripts/localBackend.js) through its
# slow, shuffled proxy; the stack serves this checkout's supabase/functions (the fix). Under the run lock, AC power only,
# each step under its own time limit. Logs: scripts/me404/logs/checksME-<stamp>/.
# Usage: bash scripts/me404/checksME.sh [step …]   (no steps: all)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "checksME $*" --limit-min 0 -- bash "$PWD/scripts/me404/checksME.sh" "$@"
export VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js"
unset DV_URL
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/me404/logs/checksME-$STAMP; mkdir -p "$OUT"
STEPS=(
  "skewprobe|4|NODE_OPTIONS= node scripts/me404/skewprobe.js"
  "signups30|25|node scripts/me404/repro.js 30 20 $OUT/signups30"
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
