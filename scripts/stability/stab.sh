#!/bin/bash
# Score stability survey (design/accuracy/SURVEY_STABILITY.md): the same take, many times, on master's build (the local
# stack, the synthetic mic restarting the take at each tool's start: STAB_SYNC). Conditions: start offsets 0, 5, 11, 23 ms
# (STAB_OFFSET_MS: the whole take later against the tool's frames) and the CPU loaded (offset 0, a busy loop on every
# core). Each condition: scores.js and live.js with --branch-ref master --runs 1 (two runs of master's build: 10 per take
# over the five conditions). Under the run lock, caffeinate, AC power, each run with its own limit.
# Usage: bash scripts/stability/stab.sh [conditions…]   (default: 0 5 11 23 cpu)   REF=<git ref> (default master)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "stability $*" --limit-min 0 -- bash "$PWD/scripts/stability/stab.sh" "$@"
REF=${REF:-master}; OUT=$PWD/scripts/stability/logs/${TAG:-stab}-$(date -u +%Y-%m-%dT%H-%M-%S); mkdir -p "$OUT"
E=(env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" DV_URL= STAB_SYNC=1)
TOOLS=${TOOLS-scale,pd,mirror,rhythm,registerdrills,voicequality,emotionmode}; STIMS=${STIMS:-steady,sharp,onbeat,louder,lead}
LTOOLS=${LTOOLS-register,livefeedback,resonance}
log() { echo "$(date -u +%T) $*" >> "$OUT/progress.txt"; }
one() { local name=$1 mins=$2; shift 2
  while pmset -g batt | grep -q "Battery Power"; do log "on battery: waiting"; sleep 60; done
  log "start $name"; node scripts/runguard.js run --name "$name" --limit-min "$mins" -- "$@" > "$OUT/$name.log" 2>&1; log "done  $name exit $?"; }
for cond in ${*:-0 5 11 23 cpu}; do
  off=$cond; burn=; [ "$cond" = cpu ] && { off=0; burn=1; }
  if [ -n "$burn" ]; then for i in $(seq $(sysctl -n hw.ncpu)); do (while :; do :; done) & done; log "CPU load on ($(sysctl -n hw.ncpu) busy loops)"; fi
  [ -n "$TOOLS" ] && one scores-$cond 60 "${E[@]}" STAB_OFFSET_MS=$off node scripts/design-verify/scores.js --base $REF --branch-ref $REF --runs 1 --tools $TOOLS --stims $STIMS
  [ -n "$LTOOLS" ] && one live-$cond 20 "${E[@]}" STAB_OFFSET_MS=$off node scripts/design-verify/live.js --base $REF --branch-ref $REF --runs 1 --tools $LTOOLS --stims ${LSTIMS:-steady,sharp} --at 4100,5100,7100
  if [ -n "$burn" ]; then kill $(jobs -p) 2>/dev/null; wait 2>/dev/null; log "CPU load off"; fi
done
log "all done"
