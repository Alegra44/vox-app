#!/bin/bash
# Release N step 0: master against itself (--branch-ref master), scores4b and live, 3 runs a side, before (--no-sync: the
# fake mic as before) and after (the synced take, the default now). LOCAL stack through the slow proxy, under the run lock
# and caffeinate, AC power only. Logs: scripts/release-n/logs/syncaa-<stamp>/ (each check's own log and json in design-verify/logs).
# Usage: bash scripts/release-n/syncaa.sh [before|after|both]
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "release N syncaa $*" --limit-min 0 -- bash "$PWD/scripts/release-n/syncaa.sh" "$@"
WHICH=${1:-both}; STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/release-n/logs/syncaa-$WHICH-$STAMP; mkdir -p "$OUT"
LOCALENV=(env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" DV_URL=)
S4B="onetake,mirror,rhythm,registerdrills,vibrato,voicequality,emotionmode"
one() { local name=$1 mins=$2; shift 2
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  local t0=$(date +%s); echo "$(date -u +%T) start $name" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- "$@" > "$OUT/$name.log" 2>&1; local code=$?
  echo "$(date -u +%T) done  $name $([ $code = 0 ] && echo PASS || echo "FAIL (exit $code)") ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"; }
for mode in before after; do
  [ "$WHICH" = both ] || [ "$WHICH" = $mode ] || continue
  flag=(); [ $mode = before ] && flag=(--no-sync)
  one scores4b-$mode 80 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools $S4B --branch-ref master "${flag[@]}"
  one live-$mode 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100 --branch-ref master "${flag[@]}"
done
echo "$(date -u +%T) ALL DONE" >> "$OUT/progress.txt"
