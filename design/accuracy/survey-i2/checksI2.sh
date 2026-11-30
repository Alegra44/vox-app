#!/bin/bash
# Survey I2 (design/accuracy/SURVEY_I2.md) on the LOCAL scratch build (scratch/octave2, never pushed): the first-peak rule
# in autoCorrelate at k = each of $KS, master in the same run, on the local stack through the slow proxy. Per k: bootcheck,
# scores (the 4a tools), scores4b (the take tools), scores6 (5 runs a side), gamestates, survey.js (compared with master's
# run, once). Under the run lock, AC power only, each step under its own time limit. Logs: scripts/survey-i2/logs/checksI2-<stamp>/.
# Usage: [KS="0.8 0.85 0.9"] bash scripts/survey-i2/checksI2.sh
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "checksI2" --limit-min 0 -- bash "$PWD/scripts/survey-i2/checksI2.sh" "$@"
export VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js"
unset DV_URL
KS=${KS:-0.8 0.85 0.9}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/survey-i2/logs/checksI2-$STAMP; mkdir -p "$OUT"
step() { # name minutes command
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  t0=$(date +%s); echo "$(date +%T) start $1" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$1" --limit-min "$2" -- bash -c "$3" > "$OUT/$1.log" 2>&1; code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date +%T) done  $1 $v ($(( ($(date +%s) - t0) / 60 )) min) $(grep -hE 'GATE|passed|FAIL|PASS' "$OUT/$1.log" | tail -1 | cut -c1-140)" >> "$OUT/progress.txt"
}
step survey-master 50 "node scripts/scoring-verify/survey.js --ref master --out $OUT/survey-master.json"
for k in $KS; do
  sed -i '' -E "s/^const OCT_FIRST_K = [0-9.]+;/const OCT_FIRST_K = $k;/" deploy/index.html
  grep -q "^const OCT_FIRST_K = $k;" deploy/index.html || { echo "k $k not set" >> "$OUT/progress.txt"; exit 1; }
  step "k$k-bootcheck" 6 "node scripts/design-verify/bootcheck.js"
  step "k$k-scores" 60 "node scripts/design-verify/scores.js"
  step "k$k-scores4b" 80 "node scripts/design-verify/scores.js --tools onetake,mirror,rhythm,registerdrills,vibrato,voicequality,emotionmode"
  step "k$k-scores6" 90 "node scripts/design-verify/scores.js --tools pd,staykey,karaoke,emotion --runs 5"
  step "k$k-gamestates" 30 "node scripts/design-verify/gamestates.js"
  step "k$k-survey" 50 "node scripts/scoring-verify/survey.js --out $OUT/survey-k$k.json && node scripts/scoring-verify/compare.js $OUT/survey-master.json $OUT/survey-k$k.json"
done
echo "$(date +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
