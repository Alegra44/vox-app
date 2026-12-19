#!/bin/bash
# Release O's checks (design/content/RELEASE_O.md), on the LOCAL stack through the slow proxy, under the run lock and
# caffeinate, on AC power only, each run under its own limit. Silent. Logs: scripts/release-o/logs/<step>-<stamp>/.
#   new     O's own checks: runs.js at intermediate ×3, at beginner and professional ×1; flow.js ×3
#   full    the full local run against master: mprobe all-cases and ycprobe; stopcheck ×3; the vocal-load and warm-up
#           pairs (master's worktree, M=<dir>, default ../voxcoach-nm, then the branch); house; scores (Scale Run's Echo),
#           scores6, scores4b (Rhythm's Clicks) and live against master (a scores4b or live failure: the A/B, by itself);
#           Velvet Hour's runs (N's, still on this branch); new; the choir gate (choirregress.sh working master: production
#           Supabase must answer)
#   rest    after full: the batch1 pair again, the A/B on scores4b and live
#   ab      the A/B rule (as release M): 3 runs of the branch against master and 3 of master against itself; settle.js
#   <name>  one part of full: probes, stopcheck, pairs, others, new, choir
# Usage: bash scripts/release-o/ocheck.sh <step> [tag]
cd "$(dirname "$0")/../.."
B_DIR=$PWD; M_DIR=${M:-$(cd ../voxcoach-nm 2>/dev/null && pwd)}
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "release O $*" --limit-min 0 -- bash "$PWD/scripts/release-o/ocheck.sh" "$@"
STEP=$1; STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/release-o/logs/$STEP${2:+-$2}-$STAMP; mkdir -p "$OUT"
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
  one velvet-1 15 "${LOCALENV[@]}" node scripts/choir-verify/velvet.js http://localhost:8771/
  kill $SRV 2>/dev/null
}
new() {
  for i in 1 2 3; do one runs-$i 30 "${LOCALENV[@]}" node scripts/release-o/runs.js --out "$OUT/runs-$i.json"; done
  for lv in beginner professional; do one runs-$lv 30 "${LOCALENV[@]}" node scripts/release-o/runs.js --level $lv --out "$OUT/runs-$lv.json"; done
  for i in 1 2 3; do one flow-$i 40 "${LOCALENV[@]}" node scripts/release-o/flow.js --out "$OUT/flow-$i.json"; done
}
probes() {
  one mprobe 70 "${LOCALENV[@]}" node scripts/release-m/mprobe.js all-cases
  one yc 18 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases
}
case $STEP in
  new) new ;;
  rest) # after the full run (2026-12-13): the batch1 pair again (the PD first-note flake), the A/B on scores4b and live
      two batch1 34 "node scripts/vocal-load-verify/batch1.js"
      AB="scores4b live" ab ;;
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
        [ -n "$failed" ] && echo "$(date -u +%T) $failed failed: the A/B (ab) decides" >> "$OUT/progress.txt"
        velvet; new
      fi
      [[ $STEP = full || $STEP = choir ]] && one choir 900 "${LOCALENV[@]}" bash scripts/choir-verify/choirregress.sh working master ;;
  *) echo "unknown step $STEP"; exit 2 ;;
esac
echo "$(date -u +%T) all done" >> "$OUT/progress.txt"
