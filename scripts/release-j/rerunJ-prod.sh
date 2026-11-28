#!/bin/bash
# Release J on production: the reruns of the first run's failures (prodJ-2026-11-28T07-55-22), J's site and H2's
# deployment alternating in the same run (the rollback rule): bootcheck, home-shots, navcheck (prod.sh, PROD_SITE);
# outoforder on J's site only (J's rewrite tests what H2 doesn't have). Under the run lock, AC power only.
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "rerunJ-prod" --limit-min 0 -- bash "$PWD/scripts/release-j/rerunJ-prod.sh" "$@"
unset VOX_BACKEND NODE_OPTIONS
J=https://deploy-alegra1122.vercel.app/
H2=https://deploy-d6ivu1hun-alegra1122.vercel.app/
BASE=$(git log -1 --format=%P "$(git log --merges -1 --format=%H master)" | cut -d' ' -f1)
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/release-j/logs/prodJ-rerun-$STAMP; mkdir -p "$OUT"
run() { # name side mins cmd
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  t0=$(date +%s); echo "$(date +%T) start $1 ($2)" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$1-$2" --limit-min "$3" -- bash -c "$4" > "$OUT/$1-$2.log" 2>&1; code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date +%T) done  $1 ($2) $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
}
run outoforder J 14 "env DV_URL=$J node scripts/reliability-verify/outoforder.js"
for round in 1 2; do
  for side in J H2; do
    site=$J; [ $side = H2 ] && site=$H2
    run "core$round" $side 0 "env PROD_SITE=$site SCORES_BASE=$BASE ONLY=\"bootcheck home-shots navcheck\" bash scripts/design-verify/prod.sh $OUT/shots-$side-$round"
  done
done
run outoforder J2 14 "env DV_URL=$J node scripts/reliability-verify/outoforder.js"
echo "$(date +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
