#!/bin/bash
# Survey I2: the tools on real VocalSet voices (the takes whose clean frames the first-peak rule changes, and controls),
# survey.js's --voice mode (Performance Director, Karaoke Coach, Emotional Singing; each take's steady stretch at
# −20 dBFS, vocalset.sh's table, as release E's checks), master and the scratch build at k = each of $KS, in one run.
# LOCAL stack through the slow proxy, the run lock, AC power only. Logs: scripts/survey-i2/logs/vsI2-<stamp>/.
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec node scripts/runguard.js run --name "vsI2" --limit-min 0 -- bash "$PWD/scripts/survey-i2/vsI2.sh" "$@"
export VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js"
unset DV_URL
VS=$HOME/VoxCoachTestData/vocalset
KS=${KS:-0.8 0.85 0.9}
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/survey-i2/logs/vsI2-$STAMP; mkdir -p "$OUT"
TABLE="vibrato-1154 14.4 15.7 4.2
vibrato-2417 16.1 17.7 0.9
vibrato-2961 11.7 13.5 17.2
vibrato-3131 6.6 9.2 14.9
vibrato-628 23.6 25.5 5.9
vibrato-772 1.6 3.7 6.1
straight-286 3.6 5.9 6.3
straight-625 8.1 9.9 15.0"
run() { # side ref-args
  while read -r n from to gain; do
    while pmset -g batt | grep -q "Battery Power"; do sleep 60; done
    echo "$(date +%T) start $1 $n" >> "$OUT/progress.txt"
    node scripts/runguard.js run --name "vs-$1-$n" --limit-min 12 -- node scripts/scoring-verify/survey.js $2 --tools pd,karaoke,emotion --stims ontime --runs 1 --voice $VS/$n.wav --voice-from $from --voice-to $to --voice-gain-db $gain --out $OUT/vs-$1-$n.json > "$OUT/vs-$1-$n.log" 2>&1
    echo "$(date +%T) done  $1 $n exit $?" >> "$OUT/progress.txt"
  done <<< "$TABLE"
}
run master "--ref master"
for k in $KS; do
  sed -i '' -E "s/^const OCT_FIRST_K = [0-9.]+;/const OCT_FIRST_K = $k;/" deploy/index.html
  grep -q "^const OCT_FIRST_K = $k;" deploy/index.html || { echo "k $k not set" >> "$OUT/progress.txt"; exit 1; }
  run "k$k" ""
done
echo "$(date +%T) ALL DONE" >> "$OUT/progress.txt"
echo "$OUT"
