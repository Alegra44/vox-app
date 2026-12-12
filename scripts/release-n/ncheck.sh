#!/bin/bash
# Release N's checks (design/content/RELEASE_N.md), on the LOCAL stack through the slow proxy, under the run lock and
# caffeinate, on AC power only, each run under its own limit. Logs: scripts/release-n/logs/<step>-<stamp>/.
#   velvet  part 5, Velvet Hour's own runs: velvet-check.js (every note a chord tone); choir-verify/velvet.js ×3 on the
#           working copy (served on :8771); scores6 on the song (SCORES_SONG=velvet: Performance Director, Stay in Key,
#           Karaoke, Emotional Singing; steady and lead), the branch's commit against the working copy
#   ripple  part 6: live.js Resonance on the vibrato take, against master (steady and sharp run in live below)
#   full    step 7: mprobe all-cases and ycprobe (release M's probes); stopcheck ×3; the vocal-load and warm-up pairs
#           (master's worktree, M=<dir>, default ../voxcoach-nm, then the branch); house; scores, scores6, scores4b and
#           live against master (a scores4b or live failure: the A/B, by itself); velvet; ripple; the choir gate
#           (choirregress.sh working master)
#   ab      the A/B rule (as release M): 3 runs of the branch against master and 3 of master against itself; settle.js
#   <name>  one part of full: probes, stopcheck, pairs, others, choir
# Usage: bash scripts/release-n/ncheck.sh <step> [tag]
cd "$(dirname "$0")/../.."
B_DIR=$PWD; M_DIR=${M:-$(cd ../voxcoach-nm 2>/dev/null && pwd)}
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "release N $*" --limit-min 0 -- bash "$PWD/scripts/release-n/ncheck.sh" "$@"
STEP=$1; STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/release-n/logs/$STEP${2:+-$2}-$STAMP; mkdir -p "$OUT"
LOCALENV=(env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" DV_URL=)
S4B="onetake,mirror,rhythm,registerdrills,vibrato,voicequality,emotionmode"
CDNS=$(grep -o '<script src="https://[^"]*"' deploy/index.html | sed 's/<script src="//;s/"//')
cdn_ok() { local u c; for u in $CDNS; do c=$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$u"); [ "$c" = 200 ] || { echo "$u → ${c:-no answer}"; return 1; }; done; }
one() { # name limit-min cmd…
  local name=$1 mins=$2; shift 2
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  local tries=0 why
  while ! why=$(cdn_ok); do tries=$((tries+1)); echo "$(date -u +%T) CDN unreachable before $name ($why), try $tries of 5" >> "$OUT/progress.txt"
    [ $tries -ge 5 ] && { echo "$(date -u +%T) STOPPED: the CDN unreachable 5 times before $name" >> "$OUT/progress.txt"; exit 2; }; sleep 60; done
  local t0=$(date +%s); echo "$(date -u +%T) start $name" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- "$@" > "$OUT/$name.log" 2>&1; local code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date -u +%T) done  $name $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
  return $code
}
two() { # two <name> <limit-min> <command>: master's worktree, then the branch, each with its own checkout's scripts
  for side in master branch; do
    local dir=$B_DIR; [ $side = master ] && dir=$M_DIR
    (cd "$dir" && one "$1-$side" "$2" env VOX_BACKEND=local NODE_OPTIONS="--require $dir/scripts/localBackend.js" DV_URL= bash -c "$3")
  done
}
ab() {
  local which=${AB:-scores4b live} args=()
  for i in 1 2 3; do for side in N P; do
    mkdir -p "$OUT/ab-$side$i"; local ref=(); [ $side = P ] && ref=(--branch-ref master)
    for c in $which; do
      case $c in
        scores4b) one ab-$side$i-scores4b 80 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools $S4B "${ref[@]}" ;;
        live)     one ab-$side$i-live 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100 "${ref[@]}" ;;
      esac
      cp "$OUT/ab-$side$i-$c.log" "$OUT/ab-$side$i/$c.log"
    done
    args+=("$side:$OUT/ab-$side$i")
  done; done
  node scripts/design-verify/settle.js "${args[@]}" --json "$OUT/ab-settle.json" > "$OUT/ab-settle.txt" 2>&1; local v=$?
  echo "$(date -u +%T) AB ($which): $(grep VERDICT "$OUT/ab-settle.txt") (exit $v)" >> "$OUT/progress.txt"
}
velvet() {
  one velvet-check 2 node scripts/release-n/velvet-check.js
  (cd deploy && exec python3 -m http.server 8771 >/dev/null 2>&1) & local SRV=$!; sleep 2
  for i in 1 2 3; do one velvet-$i 15 "${LOCALENV[@]}" node scripts/choir-verify/velvet.js http://localhost:8771/; done
  kill $SRV 2>/dev/null
  one scores6-velvet 120 "${LOCALENV[@]}" env SCORES_SONG=velvet node scripts/design-verify/scores.js --tools pd,staykey,karaoke,emotion --stims steady,lead --base content/n
}
ripple() { one ripple-vibrato 20 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100 --tools resonance --stims vibrato; }
probes() {
  one mprobe 70 "${LOCALENV[@]}" node scripts/release-m/mprobe.js all-cases
  one yc 18 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases
}
case $STEP in
  velvet) velvet ;;
  rest2) # rest after the network dropped at 16:21 UTC (the CDN unreachable): batch1, the scores4b A/B, the choir gate
      two batch1 34 "node scripts/vocal-load-verify/batch1.js"
      AB=scores4b ab
      one choir 900 "${LOCALENV[@]}" bash scripts/choir-verify/choirregress.sh working master ;;
  rest) # after the stopped full run (2026-12-12): the Velvet Hour scores again (tools6's limit fixed), batch1 again (the PD
        # first-note flake), live against master (the band held out), the scores4b A/B (Emotion Mode sharp 99→102), the choir gate
      one scores6-velvet 120 "${LOCALENV[@]}" env SCORES_SONG=velvet node scripts/design-verify/scores.js --tools pd,staykey,karaoke,emotion --stims steady,lead --base content/n
      two batch1 34 "node scripts/vocal-load-verify/batch1.js"
      one live 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100
      AB=scores4b ab
      one choir 900 "${LOCALENV[@]}" bash scripts/choir-verify/choirregress.sh working master ;;
  ripple) ripple ;;
  ab) ab ;;
  full|probes|stopcheck|pairs|others|choir)
      [[ $STEP = full || $STEP = probes ]] && probes
      if [[ $STEP = full || $STEP = stopcheck ]]; then for i in 1 2 3; do one stopcheck-$i 38 "${LOCALENV[@]}" node scripts/design-verify/stopcheck.js; done; fi
      if [[ $STEP = full || $STEP = pairs ]]; then
        for s in batch1:34 batch2:26 batch3a:34 batch3b:40 batch3c:12 verify:6 persist:10 outbox:24 pilot:10 hearme:6; do
          two "${s%%:*}" "${s##*:}" "node scripts/vocal-load-verify/${s%%:*}.js"; done
        two warmup-entries 36 "node scripts/warmup-verify/entries.js"
        two bootcheck 6 "node scripts/design-verify/bootcheck.js"
      fi
      if [[ $STEP = full || $STEP = others ]]; then
        one house 150 "${LOCALENV[@]}" node scripts/design-verify/house.js --base master
        one scores 60 "${LOCALENV[@]}" node scripts/design-verify/scores.js
        one scores6 90 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools pd,staykey,karaoke,emotion
        failed=""
        one scores4b 80 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools $S4B || failed="$failed scores4b"
        one live 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100 || failed="$failed live"
        [ -n "$failed" ] && echo "$(date -u +%T) $failed failed: see whether only the ripple moved before the A/B" >> "$OUT/progress.txt"
        velvet; ripple
      fi
      [[ $STEP = full || $STEP = choir ]] && one choir 900 "${LOCALENV[@]}" bash scripts/choir-verify/choirregress.sh working master ;;
  *) echo "unknown step $STEP"; exit 2 ;;
esac
echo "$(date -u +%T) all done" >> "$OUT/progress.txt"
