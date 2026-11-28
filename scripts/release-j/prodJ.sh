#!/bin/bash
# Release J on production (design/reliability/RELEASE_J.md, "Review and deploy", step 3), against
# https://deploy-alegra1122.vercel.app/ and the production backend (0012 and J's api, deployed in steps a and b):
#   core          prod.sh's core run (bootcheck, house, warmup-tracking, levelup, youstates, scores and the rest;
#                 SCORES_BASE = master before J's merge, release H2's build, served locally)
#   stale         Survey J's five repro cases          lostanswer  the retry case (+7 once; +107)
#   erase         erase on the phone, a stale laptop save
#   oldapp        an old-app save: H2's deployment (no if_version) next to the J site
#   twotabs       two tabs on one device saving in turn; a level crossed by a merge, announced once
#   outoforder    J's rewrite                           progresssave  erasecheck  outbox  streak  roundtrip
# Under the run lock, on AC power only, each under its own time limit (prod.sh keeps its own per-suite limits). Every
# script deletes its test accounts. Logs: prod.sh's own (scripts/design-verify/logs/prod-<stamp>/) and
# scripts/release-j/logs/prodJ-<stamp>/.
# SITE=<url> runs the same steps against another deployment (H2's, for the rollback rule's same-run comparison).
# Usage: bash scripts/release-j/prodJ.sh [step …]  (no steps: all but rerun)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "prodJ $*" --limit-min 0 -- bash "$PWD/scripts/release-j/prodJ.sh" "$@"
unset VOX_BACKEND NODE_OPTIONS
P=${SITE:-https://deploy-alegra1122.vercel.app/}
H2=https://deploy-d6ivu1hun-alegra1122.vercel.app/
MERGE=${MERGE:-$(git log --merges -1 --format=%H master)}
BASE=$(git log -1 --format=%P "$MERGE" | cut -d' ' -f1)
TAG=${TAG:-prodJ}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/release-j/logs/$TAG-$STAMP; mkdir -p "$OUT"
STEPS=(
  "core|0|env SCORES_BASE=$BASE bash scripts/design-verify/prod.sh $OUT/shots"
  "rerun|0|env SCORES_BASE=$BASE ONLY=\"$RERUN\" bash scripts/design-verify/prod.sh $OUT/shots"
  "stale|25|env DV_URL=$P node scripts/survey-j/stale.js --out $OUT/stale"
  "lostanswer|6|env DV_URL=$P node scripts/survey-j/lostanswer.js"
  "erase|8|env DV_URL=$P node scripts/release-j/erase.js"
  "oldapp|8|env DV_URL=$P node scripts/release-j/oldapp.js --old $H2"
  "twotabs|8|env DV_URL=$P node scripts/release-j/twotabs.js"
  "outoforder|14|env DV_URL=$P node scripts/reliability-verify/outoforder.js"
  "progresssave|12|env DV_URL=$P node scripts/backend-verify/progresssave.js"
  "erasecheck|8|env DV_URL=$P node scripts/backend-verify/erasecheck.js"
  "outbox|24|env DV_URL=$P node scripts/vocal-load-verify/outbox.js"
  "roundtrip|6|node scripts/warmup-verify/roundtrip.js"
  "streak|16|env WU_URL=$P node scripts/warmup-verify/streak.js $OUT/streak.json"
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
