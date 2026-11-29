#!/bin/bash
# Release K on production (design/reliability/RELEASE_K.md, "Review and deploy", step 3), against
# https://deploy-alegra1122.vercel.app/ (K, dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62) and the production api (version 12):
#   core          prod.sh's core run (bootcheck, house, home-shots, youstates, scores and the rest; SCORES_BASE = master
#                 before K's merge, served locally)
#   signups30     30 sign-ups through the page, 60 s apart (scripts/me404/repro.js)   signupcommon  common.js signUp ×10
#   onboard       onboarding, J's deployment against K's (both on the production backend)
#   kcheck        the first GET /me answered 503 or dropped (injected in the page), after sign-in and after sign-up
#   progresssave  roundtrip  outoforder
# Under the run lock, on AC power only, each under its own time limit (prod.sh keeps its own per-suite limits). Every
# script deletes its test accounts. Logs: prod.sh's own (scripts/design-verify/logs/prod-<stamp>/) and
# scripts/release-k/logs/prodK-<stamp>/.
# SITE=<url> runs the same steps against another deployment (J's, for the rollback rule's same-run comparison);
# RERUN="suite …" with the step "rerun" runs those prod.sh suites again.
# Usage: bash scripts/release-k/prodK.sh [step …]  (no steps: all but rerun)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "prodK $*" --limit-min 0 -- bash "$PWD/scripts/release-k/prodK.sh" "$@"
unset VOX_BACKEND NODE_OPTIONS
P=${SITE:-https://deploy-alegra1122.vercel.app/}
J=https://deploy-dbil9qftj-alegra1122.vercel.app/
MERGE=${MERGE:-$(git log --merges -1 --format=%H --grep='Merge fix/k' master)}
BASE=$(git log -1 --format=%P "$MERGE" | cut -d' ' -f1)
TAG=${TAG:-prodK}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/release-k/logs/$TAG-$STAMP; mkdir -p "$OUT"
STEPS=(
  "core|0|env SCORES_BASE=$BASE PROD_SITE=$P bash scripts/design-verify/prod.sh $OUT/shots"
  "rerun|0|env SCORES_BASE=$BASE PROD_SITE=$P ONLY=\"$RERUN\" bash scripts/design-verify/prod.sh $OUT/shots"
  "signups30|45|env DV_URL=$P node scripts/me404/repro.js 30 60 $OUT/signups30"
  "signupcommon|12|env DV_URL=$P node scripts/me404/signupcommon.js 10"
  "onboard|10|env DV_URL=$P node scripts/design-verify/onboard.js --base $J --branch-ref $P --out $OUT/onboard"
  "kcheck|15|env DV_URL=$P node scripts/release-k/kcheck.js"
  "progresssave|12|env DV_URL=$P node scripts/backend-verify/progresssave.js"
  "roundtrip|6|node scripts/warmup-verify/roundtrip.js"
  "outoforder|14|env DV_URL=$P node scripts/reliability-verify/outoforder.js"
)
want=" $* "
for s in "${STEPS[@]}"; do
  IFS='|' read -r name mins cmd <<< "$s"
  [ -z "$*" ] && [ "$name" = rerun ] && continue
  [ -n "$*" ] && [[ "$want" != *" $name "* ]] && continue
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  t0=$(date +%s); echo "$(date +%T) start $name (site $P, merge $MERGE, base $BASE)" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- bash -c "$cmd" > "$OUT/$name.log" 2>&1; code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date +%T) done  $name $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
done
echo "$(date +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
