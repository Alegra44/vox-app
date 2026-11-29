#!/bin/bash
# ME404 on production (design/reliability/ME404.md, "Review and deploy", step 3), against https://deploy-alegra1122.vercel.app/
# and the production api with the fix (version 11, deployed 2026-11-29):
#   signups30     30 sign-ups through the page, 60 s apart (repro.js)     signupcommon  common.js signUp ×10
#   core          prod.sh: bootcheck, home-shots, house
#   progresssave  roundtrip  outoforder
# Under the run lock, on AC power only, each under its own time limit (prod.sh keeps its own per-suite limits). Every
# script deletes its test accounts. Logs: scripts/me404/logs/prodME-<stamp>/ (prod.sh's own in scripts/design-verify/logs/).
# Usage: bash scripts/me404/prodME.sh [step …]  (no steps: all)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "prodME $*" --limit-min 0 -- bash "$PWD/scripts/me404/prodME.sh" "$@"
unset VOX_BACKEND NODE_OPTIONS
P=${SITE:-https://deploy-alegra1122.vercel.app/}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/me404/logs/prodME-$STAMP; mkdir -p "$OUT"
STEPS=(
  "signups30|45|env DV_URL=$P node scripts/me404/repro.js 30 60 $OUT/signups30"
  "signupcommon|12|env DV_URL=$P node scripts/me404/signupcommon.js 10"
  "core|0|env ONLY=\"bootcheck home-shots house\" bash scripts/design-verify/prod.sh $OUT/shots"
  "progresssave|12|env DV_URL=$P node scripts/backend-verify/progresssave.js"
  "roundtrip|6|node scripts/warmup-verify/roundtrip.js"
  "outoforder|14|env DV_URL=$P node scripts/reliability-verify/outoforder.js"
)
want=" $* "
for s in "${STEPS[@]}"; do
  IFS='|' read -r name mins cmd <<< "$s"
  [ -n "$*" ] && [[ "$want" != *" $name "* ]] && continue
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  t0=$(date +%s); echo "$(date +%T) start $name (site $P)" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- bash -c "$cmd" > "$OUT/$name.log" 2>&1; code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date +%T) done  $name $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
done
echo "$(date +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
