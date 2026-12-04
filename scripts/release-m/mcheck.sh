#!/bin/bash
# Release M's checks (design/reliability/RELEASE_M.md), on the LOCAL stack through the slow proxy, under the run lock and
# caffeinate, on AC power only, each run under its own limit. Logs: scripts/release-m/logs/<step>-<stamp>/.
#   probes  part 1's probes (mprobe.js: counters, sampling, ticker, all ten tools) on master (--base master, must fail)
#           and on the working copy (must pass); part 3's switchwait.js on master and the working copy
#   vl      part 3: L's vlcheck (a, b, c, c2) and release C's switch checks (day.js: three zones and the switch)
#   yc      part 2: ycprobe --cases (the damaged-take message in four languages)
#   full    as for L: probes, vl, yc; stopcheck ×10 and ×2 with --base master; the
#           vocal-load and warm-up pairs (master's worktree, M=<dir>, default ../voxcoach-mm, then the branch); house;
#           scores (the 4a tools), scores6 (pd, staykey, karaoke, emotion), scores4b and live (each against master);
#           the choir gate (choirregress.sh working master). If scores4b or live fails: the A/B (below), by itself
#   ab      the A/B rule, locally: the failed check(s), 3 runs of the branch against master and 3 of master against
#           itself (--branch-ref master), alternating; settle.js decides (REAL: exit 3)
#   rerun   part 4's targeted rerun (2026-12-04): mprobe all-cases (the ten tools, the probes and Breath's leave) on master
#           and the branch; ycprobe --cases; stopcheck ×3; bootcheck, batch2, batch3a (master's worktree, then the
#           branch); livevq (each side's deploy/ served on :8765); live (by the A/B rule: a failure runs ab by itself); house
#   <name …>  one part of full: stopcheck, pairs, others, choir
#   (secondtap.js, release L's audit probe, is deleted: mprobe.js replaces it)
# Usage: bash scripts/release-m/mcheck.sh <step> [tag]   (ab: AB="scores4b live" to choose)
cd "$(dirname "$0")/../.."
B_DIR=$PWD; M_DIR=${M:-$(cd ../voxcoach-mm 2>/dev/null && pwd)}
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "release M $*" --limit-min 0 -- bash "$PWD/scripts/release-m/mcheck.sh" "$@"
STEP=$1; STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/release-m/logs/$STEP${2:+-$2}-$STAMP; mkdir -p "$OUT"
LOCALENV=(env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" DV_URL=)
S4B="onetake,mirror,rhythm,registerdrills,vibrato,voicequality,emotionmode"
CDNS=$(grep -o '<script src="https://[^"]*"' deploy/index.html | sed 's/<script src="//;s/"//')
cdn_ok() { local u c; for u in $CDNS; do c=$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$u"); [ "$c" = 200 ] || { echo "$u → ${c:-no answer}"; return 1; }; done; }
one() { # name limit-min cmd…
  local name=$1 mins=$2; shift 2
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/progress.txt"; sleep 60; done
  local tries=0 why # the page loads supabase-js and html2canvas from CDNs: a dropped connection fails every step at once (2026-12-03)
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
probes() {
  one mprobe-master 60 "${LOCALENV[@]}" node scripts/release-m/mprobe.js --base master
  one mprobe-branch 60 "${LOCALENV[@]}" node scripts/release-m/mprobe.js
  one switchwait-master 8 "${LOCALENV[@]}" node scripts/release-m/switchwait.js --base master
  one switchwait-branch 8 "${LOCALENV[@]}" node scripts/release-m/switchwait.js
}
vl() {
  one vlcheck 16 "${LOCALENV[@]}" node scripts/vl-read-limit/vlcheck.js a b c c2
  one day 40 "${LOCALENV[@]}" node scripts/day-verify/day.js
}
ab() { # the A/B rule, locally: N = the branch against master, P = master against itself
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
case $STEP in
  probes) probes ;;
  vl) vl ;;
  yc) one yc 18 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases ;;
  ab) ab ;;
  choiraa) one choir-aa 240 "${LOCALENV[@]}" env ONLY="${ONLY:-live5}" RUNS=${RUNS:-3} bash scripts/choir-verify/choirregress.sh master master ;; # A/A: master against itself
  choirre) one choir-rerun 240 "${LOCALENV[@]}" env ONLY="${ONLY:-live live5 p7}" bash scripts/choir-verify/choirregress.sh working master ;; # the gate's moved scripts again
  rerun)
      one mprobe-master 70 "${LOCALENV[@]}" node scripts/release-m/mprobe.js --base master all-cases
      one mprobe-branch 70 "${LOCALENV[@]}" node scripts/release-m/mprobe.js all-cases
      one yc 18 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases
      for i in 1 2 3; do one stopcheck-$i 38 "${LOCALENV[@]}" node scripts/design-verify/stopcheck.js; done
      two bootcheck 6 "node scripts/design-verify/bootcheck.js"
      two batch2 26 "node scripts/vocal-load-verify/batch2.js"
      two batch3a 34 "node scripts/vocal-load-verify/batch3a.js"
      for side in master branch; do
        SRVDIR=$(mktemp -d); if [ $side = master ]; then git archive master deploy | tar -x -C "$SRVDIR"; else cp -R deploy "$SRVDIR/"; fi
        (cd "$SRVDIR/deploy" && exec python3 -m http.server 8765 >/dev/null 2>&1) & SRV=$!; sleep 2
        one livevq-$side 12 "${LOCALENV[@]}" node scripts/vq-verify/livevq.js http://localhost:8765/
        kill $SRV; rm -rf "$SRVDIR"
      done
      one live 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100 || AB=live ab
      one house 150 "${LOCALENV[@]}" node scripts/design-verify/house.js --base master ;;
  full|stopcheck|pairs|others|choir)
      if [[ $STEP = full ]]; then probes; vl; one yc 18 "${LOCALENV[@]}" node scripts/stopcheck/ycprobe.js --cases; fi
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
        one scores 60 "${LOCALENV[@]}" node scripts/design-verify/scores.js
        one scores6 90 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools pd,staykey,karaoke,emotion
        failed=""
        one scores4b 80 "${LOCALENV[@]}" node scripts/design-verify/scores.js --tools $S4B || failed="$failed scores4b"
        one live 30 "${LOCALENV[@]}" node scripts/design-verify/live.js --runs 3 --at 4100,5100,7100 || failed="$failed live"
        [ -n "$failed" ] && AB="${failed# }" ab
      fi
      if [[ $STEP = full || $STEP = choir ]]; then
        one choir 900 "${LOCALENV[@]}" bash scripts/choir-verify/choirregress.sh working master
      fi ;;
  *) echo "unknown step $STEP"; exit 2 ;;
esac
echo "$(date -u +%T) all done" >> "$OUT/progress.txt"
