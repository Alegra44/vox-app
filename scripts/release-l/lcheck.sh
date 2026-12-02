#!/bin/bash
# Release L's checks (design/reliability/RELEASE_L.md), on the LOCAL stack through the slow proxy, under the run lock and
# caffeinate, on AC power only, each run under its own limit. Logs: scripts/release-l/logs/<step>-<stamp>/.
#   yc     part 1: ycprobe.js --cases on master (--base master) and on the working copy
#   vl     part 2: scripts/vl-read-limit/vlcheck.js (a, b, c) on master and on the working copy
#   full   step 4: vl and yc again; stopcheck (fixed) ×10 on the working copy (must be 10/10) and ×2 with --base master
#          (the contrast); master (a worktree, M=<dir>, default ../voxcoach-lm) and the branch, one after the other:
#          batch1, batch2, batch3a, batch3b, batch3c, verify, persist, outbox, pilot, hearme (the vocal-load checks),
#          warmup-entries, bootcheck; house, scores4b and live (each compares --base master itself); the choir scripts
#          (choirregress.sh working master: 21 scripts, 3 runs a side, choircompare.js)
#   fix1   the damaged-take fix: ycprobe --cases (working copy) and stopcheck ×3
#   <name …>  just those steps of full (e.g. "pairs", "stopcheck", "choir")
# Usage: bash scripts/release-l/lcheck.sh <step> [tag]
cd "$(dirname "$0")/../.."
B_DIR=$PWD; M_DIR=${M:-$(cd ../voxcoach-lm 2>/dev/null && pwd)}
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "release L $*" --limit-min 0 -- bash "$PWD/scripts/release-l/lcheck.sh" "$@"
STEP=$1; STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/release-l/logs/$STEP${2:+-$2}-$STAMP; mkdir -p "$OUT"
LOCALENV=(env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" DV_URL=)
one() { # name limit-min cmd…
  local name=$1 mins=$2; shift 2
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  local t0=$(date +%s); echo "$(date -u +%T) start $name" >> "$OUT/progress.txt"
  node scripts/runguard.js run --name "$name" --limit-min "$mins" -- "$@" > "$OUT/$name.log" 2>&1; local code=$?
  [ $code = 0 ] && v=PASS || v="FAIL (exit $code)"
  echo "$(date -u +%T) done  $name $v ($(( ($(date +%s) - t0) / 60 )) min)" >> "$OUT/progress.txt"
}
case $STEP in
  yc) one yc-master 15 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases --base master
      one yc-branch 15 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases ;;
  vl) one vl-branch 16 "${LOCALENV[@]}" node scripts/vl-read-limit/vlcheck.js a b c c2
      one vl-master-a 8 "${LOCALENV[@]}" node scripts/vl-read-limit/vlcheck.js a --base master ;;
  full|pairs|stopcheck|choir|others|vlyc)
      two() { # two <name> <limit-min> <command>: master's worktree, then the branch, each with its own checkout's scripts
        for side in master branch; do
          local dir=$B_DIR; [ $side = master ] && dir=$M_DIR
          (cd "$dir" && one "$1-$side" "$2" env VOX_BACKEND=local NODE_OPTIONS="--require $dir/scripts/localBackend.js" DV_URL= bash -c "$3")
        done
      }
      if [[ $STEP = full || $STEP = vlyc ]]; then
        one vl-branch 16 "${LOCALENV[@]}" node scripts/vl-read-limit/vlcheck.js a b c c2
        one vl-master-a 8 "${LOCALENV[@]}" node scripts/vl-read-limit/vlcheck.js a --base master
        one yc-master 15 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases --base master
        one yc-branch 15 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases
      fi
      if [[ $STEP = full || $STEP = stopcheck ]]; then
        for i in $(seq 1 10); do one stopcheck-$i 38 "${LOCALENV[@]}" node scripts/design-verify/stopcheck.js; done
        for i in 1 2; do one stopcheck-master-$i 38 "${LOCALENV[@]}" node scripts/design-verify/stopcheck.js --base master; done
      fi
      if [[ $STEP = full || $STEP = pairs ]]; then
        for s in batch1:34 batch2:26 batch3a:34 batch3b:40 batch3c:12 verify:6 persist:10 outbox:24 pilot:10 hearme:6; do
          two "${s%%:*}" "${s##*:}" "node scripts/vocal-load-verify/${s%%:*}.js"; done
        two warmup-entries 36 "node scripts/warmup-verify/entries.js"
        two bootcheck 6 "node scripts/design-verify/bootcheck.js"
      fi
      if [[ $STEP = full || $STEP = others ]]; then
        one house 150 "${LOCALENV[@]}" node scripts/design-verify/house.js --base master
        one scores4b 80 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools onetake,mirror,rhythm,registerdrills,vibrato,voicequality,emotionmode
        one live 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100
      fi
      if [[ $STEP = full || $STEP = choir ]]; then
        one choir 900 "${LOCALENV[@]}" bash scripts/choir-verify/choirregress.sh working master
      fi ;;
  fix1) # the damaged-take fix (2026-12-02): ycprobe --cases on the working copy (8/8), stopcheck (fixed) ×3
      one yc-branch 18 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases
      for i in 1 2 3; do one stopcheck-$i 38 "${LOCALENV[@]}" node scripts/design-verify/stopcheck.js; done ;;
  reruns) # step 4's known flakes, once each: the slow proxy's gauge timing (batch2 master, batch3a branch), scores4b,
          # live, and the choir gate's two moved scripts (p5, p7)
      (cd "$M_DIR" && one batch2-master 26 env VOX_BACKEND=local NODE_OPTIONS="--require $M_DIR/scripts/localBackend.js" DV_URL= node scripts/vocal-load-verify/batch2.js)
      one batch3a-branch 34 "${LOCALENV[@]}" node scripts/vocal-load-verify/batch3a.js
      one scores4b 80 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools onetake,mirror,rhythm,registerdrills,vibrato,voicequality,emotionmode
      one live 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100
      one choir-p5p7 120 "${LOCALENV[@]}" env ONLY="p5 p7" bash scripts/choir-verify/choirregress.sh working master ;;
  aa) # master against itself, for the values that moved in step 4 and its reruns (different ones each run)
      one scores-aa 60 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools registerdrills,voicequality,mirror --branch-ref master
      one choir-aa-p7 60 "${LOCALENV[@]}" env ONLY="p7" bash scripts/choir-verify/choirregress.sh master master ;;
  *) echo "unknown step $STEP"; exit 2 ;;
esac
echo "$(date -u +%T) all done" >> "$OUT/progress.txt"
