#!/bin/bash
# GUARD.md part c, the one command (design/accuracy/GUARD_C_RUN.md). Local stack, the run lock, caffeinate, AC power, time limits.
#   build   the phone files: the timeline from the scratch build (timeline.js), one file per step (phonetrack.py --steps),
#           AAC copies (.m4a) in ~/Desktop/voxcoach-guard-files for AirDrop; the WAVs and steps.json in $FILES
#   run     the 20 steps with the phone: guardvoice.js --steps (it says which file to play, checks the Mac's input and
#           output before each step); LOUD: the Mac's volume set per step
#   dry     the same run, silent: each step's WAV fed in as the mic (--synth), no phone, no devices, nothing out loud
# Logs: scripts/guard-verify/logs/guardc-<what>-<stamp>/ (run.log, guardc.json after every step, progress.txt); the
# run's output also in scripts/guard-verify/logs/guardc-live.log (a fixed name: tail -f it to follow the steps).
# Usage: bash scripts/guard-verify/guardc.sh build|run|dry
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "guard c $*" --limit-min 0 -- bash "$PWD/scripts/guard-verify/guardc.sh" "$@"
WHAT=$1; FILES=${GUARD_FILES:-$HOME/VoxCoachTestData/guard-c}; DESK=$HOME/Desktop/voxcoach-guard-files
CONDS=off:50,chord:50,chordoff:50,chord:100,chordoff:100   # 2026-12-05: leadin and Harmony Arena dropped (part b ruled both out)
TOOLS=entrance,cutoff,memory,rhythm
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/guard-verify/logs/guardc-$WHAT-$STAMP; mkdir -p "$OUT"
LOCALENV=(env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js")
log() { echo "$(date -u +%T) $*" | tee -a "$OUT/progress.txt"; }
while pmset -g batt | grep -q "Battery Power"; do log "on battery: waiting for AC power"; sleep 60; done
case $WHAT in
  build)
    mkdir -p "$FILES" "$DESK"
    node scripts/runguard.js run --name "guard c timeline" --limit-min 3 -- "${LOCALENV[@]}" node scripts/guard-verify/timeline.js "$FILES/timeline.json" 2>&1 | tee -a "$OUT/run.log" || exit 1
    rm -f "$FILES"/[0-9][0-9]-*.wav; rm -f "$DESK"/*  # only this build's files in the Desktop folder
    python3 -I scripts/guard-verify/phonetrack.py --steps "$FILES/timeline.json" "$FILES" $CONDS $TOOLS 2>&1 | tee -a "$OUT/run.log"
    for w in "$FILES"/[0-9][0-9]-*.wav; do afconvert -f m4af -d aac -b 192000 "$w" "$DESK/$(basename "${w%.wav}").m4a" || exit 1; done
    cp "$FILES/timeline.json" "$FILES/steps.json" "$OUT/"
    log "built $(ls "$DESK"/*.m4a | wc -l | tr -d ' ') files in $DESK" ;;
  run|dry)
    [ -f "$FILES/steps.json" ] || { log "no $FILES/steps.json: run build first"; exit 2; }
    SYN=(); LIMIT=75; [ $WHAT = dry ] && { SYN=(--synth "$FILES"); LIMIT=60; }
    log "start $WHAT ($(grep -c '"file"' "$FILES/steps.json") steps, limit $LIMIT min)"
    node scripts/runguard.js run --name "guard c $WHAT" --limit-min $LIMIT -- "${LOCALENV[@]}" node scripts/guard-verify/guardvoice.js \
      --steps "$FILES/steps.json" "${SYN[@]}" --out "$OUT/guardc.json" 2>&1 | tee "$OUT/run.log" | tee "$PWD/scripts/guard-verify/logs/guardc-live.log"
    code=${PIPESTATUS[0]}; log "done $WHAT: exit $code, $(grep -c '"tool"' "$OUT/guardc.json" 2>/dev/null || echo 0) steps logged, errors $(grep -c '"error"' "$OUT/guardc.json" 2>/dev/null || true)"
    exit $code ;;
  *) echo "usage: guardc.sh build|run|dry"; exit 2 ;;
esac
