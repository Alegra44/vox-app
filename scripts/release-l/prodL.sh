#!/bin/bash
# Release L on production (design/reliability/RELEASE_L.md, deploy step), against https://deploy-alegra1122.vercel.app/
# (L, dpl_FgrbWzCA54s6zv21jxhp9aShJXFW) and the production backend (api v12, unchanged):
#   yc          ycprobe.js --cases against the live page (its holds are in the page: no proxy needed)
#   stopcheck   stopcheck (fixed) 3 times, 10 min apart (must be 3/3)
#   core        prod.sh's core run (bootcheck, house, batch1, batch3c, warm-up, scores, stopcheck, scores4b, live, …;
#               SCORES_BASE = master before L's merge, K's build, served locally)
#   batch3c     on its own (also inside core)
# SITE=<url> runs the same steps against another deployment (K's, for the rollback rule's same-run comparison).
# Under the run lock and caffeinate, on AC power only, each under its own time limit. Every script deletes its test
# accounts. Logs: scripts/release-l/logs/prodL-<stamp>/ (core: prod.sh's own, scripts/design-verify/logs/prod-<stamp>/).
# Usage: bash scripts/release-l/prodL.sh [step …]  (no steps: yc stopcheck core)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "prodL $*" --limit-min 0 -- bash "$PWD/scripts/release-l/prodL.sh" "$@"
unset VOX_BACKEND NODE_OPTIONS
P=${SITE:-https://deploy-alegra1122.vercel.app/}
K=https://deploy-mqco91pvj-alegra1122.vercel.app/
MERGE=${MERGE:-$(git log --merges -1 --format=%H master)}
BASE=$(git log -1 --format=%P "$MERGE" | cut -d' ' -f1)
TAG=${TAG:-prodL}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/release-l/logs/$TAG-$STAMP; mkdir -p "$OUT"
one() { # name limit-min cmd
  local name=$1 mins=$2 cmd=$3
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  local t0=$(date +%s); echo "$(date -u +%T) start $name (site $P)" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- bash -c "$cmd" > "$OUT/$name.log" 2>&1; local code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date -u +%T) done  $name $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
}
STEPS=${*:-yc stopcheck core}
for step in $STEPS; do case $step in
  yc)        one yc 18 "env DV_URL=$P node scripts/stopcheck/ycprobe.js --cases" ;;
  stopcheck) for i in 1 2 3; do
               [ $i -gt 1 ] && { echo "$(date -u +%T) pause 10 min" >> "$OUT/progress.txt"; sleep 600; }
               one stopcheck-$i 38 "env DV_URL=$P node scripts/design-verify/stopcheck.js"; done ;;
  core)      one core 0 "env PROD_SITE=$P SCORES_BASE=$BASE bash scripts/design-verify/prod.sh $OUT/shots" ;;
  batch3c)   one batch3c 12 "node scripts/vocal-load-verify/batch3c.js $P" ;;
  *) echo "unknown step $step" >> "$OUT/progress.txt" ;;
esac; done
echo "$(date -u +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
