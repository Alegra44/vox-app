#!/bin/bash
# STOPCHECK step 2 (design/reliability/STOPCHECK.md): the slow read on purpose, and the fixed stopcheck.
#   repro    on the LOCAL stack through the slow proxy: Sing With the Choir then Stay in Key. Case 2 (Sing With the
#            Choir at 2600 ms): its "starts again" session's GET /me/vocal-load?day held 6 s (--hold-read 6000
#            --hold-case 2); the next case is Stay in Key at 800 ms, as in K's production failure.
#   local10  the full stopcheck ×10 on the local stack through the slow proxy
#   prod3    the full stopcheck ×3 on production K (deploy-alegra1122.vercel.app), 10 min apart; each run deletes its
#            test account (common.js cleanup), and the count left is checked after each
# Under the run lock and caffeinate, on AC power only, each run under its own limit. Logs: scripts/stopcheck/logs/<step>-<stamp>/.
# Usage: bash scripts/stopcheck/fixcheck.sh <step> [tag]
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "stopcheck fix $*" --limit-min 0 -- bash "$PWD/scripts/stopcheck/fixcheck.sh" "$@"
STEP=$1; STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=scripts/stopcheck/logs/$STEP${2:+-$2}-$STAMP; mkdir -p "$OUT"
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
  repro)   one repro 8 "${LOCALENV[@]}" node scripts/design-verify/stopcheck.js --only6 --tools duet,staykey --hold-read 6000 --hold-case 2 --trace ;;
  local10) for i in $(seq 1 10); do one local-$i 25 "${LOCALENV[@]}" node scripts/design-verify/stopcheck.js; done ;;
  prod3)   for i in 1 2 3; do
             [ $i -gt 1 ] && sleep 600
             one prod-$i 25 env -u VOX_BACKEND -u NODE_OPTIONS DV_URL=https://deploy-alegra1122.vercel.app/ node scripts/design-verify/stopcheck.js
             echo "$(date -u +%T) test accounts left: $(env -u VOX_BACKEND -u NODE_OPTIONS node -e "console.log(require('./scripts/choir-verify/testAccounts').db(\"select count(*)::int n from auth.users where email like 'voxcoach-%@example.com'\")[0].n)")" >> "$OUT/progress.txt"
           done ;;
  *) echo "unknown step $STEP"; exit 2 ;;
esac
echo "$(date -u +%T) ALL DONE" >> "$OUT/progress.txt"; echo "$OUT"
