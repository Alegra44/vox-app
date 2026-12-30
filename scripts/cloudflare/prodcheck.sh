#!/bin/bash
# The core run on the live Cloudflare address (PROD_URL, production backend), in localcheck.sh's lanes: the suites that look run
# three side by side (one that fails there runs again alone, and that result counts); the suites that sing, listen or time
# run alone, one after the other. bootcheck goes first: if it fails, nothing else runs. The first Pages deployment has no
# previous one, so the scores4b/live A/B compares with the same commit's files on a plain server on this Mac (:8789).
# Waits for AC power before starting: 3 h, or until WAIT_UNTIL=HH:MM (today, this Mac's time). Silent, under the run lock. Logs: scripts/cloudflare/logs/prod-<stamp>/.
# Usage: bash scripts/cloudflare/prodcheck.sh      (REF=<the uploaded commit>, default master; PREV_SITE=<url>;
#        ONLY="batch1 live" = bootcheck and these suites only)
cd "$(dirname "$0")/../.."
if [ -z "$VOXCOACH_RUN_LOCK" ]; then # the wait: no lock held, the Mac free to sleep
  END=$(( $(date +%s) + 10800 )); [ -n "$WAIT_UNTIL" ] && END=$(date -j -f '%Y-%m-%d %H:%M:%S' "$(date +%Y-%m-%d) $WAIT_UNTIL:00" +%s)
  until pmset -g batt | grep -q "'AC Power'"; do
    [ $(date +%s) -ge $END ] && { echo "$(date +%T) STOPPED: no mains power by $(date -r $END +%H:%M); nothing was run"; exit 2; }; sleep 30; done
fi
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "cloudflare prodcheck" --limit-min 0 -- bash "$PWD/scripts/cloudflare/prodcheck.sh" "$@"
REF=$(git rev-parse "${REF:-master}"); S=$(cat PROD_URL); OUT=$PWD/scripts/cloudflare/logs/prod-$(date -u +%Y-%m-%dT%H-%M-%S); mkdir -p "$OUT"
say() { echo "$(date -u +%T) $*" | tee -a "$OUT/progress.txt"; }
TMP=$(mktemp -d); trap 'kill $SRV 2>/dev/null; rm -rf "$TMP"' EXIT
bash scripts/cloudflare/stage.sh "$REF" "$TMP/site" > /dev/null || { say "STOPPED: stage.sh"; exit 1; }
if [ -z "$PREV_SITE" ]; then
  lsof -ti tcp:8789 -sTCP:LISTEN > /dev/null && { say "STOPPED: port 8789 is taken"; exit 2; }
  python3 -m http.server 8789 --bind 127.0.0.1 -d "$TMP/site" > "$OUT/plain.log" 2>&1 & SRV=$!; PREV_SITE=http://localhost:8789/; fi
curl -s -m 60 "$S" | cmp -s - "$TMP/site/index.html" || { say "STOPPED: $S isn't $REF's page"; exit 1; }
say "commit $REF at $S (A/B against $PREV_SITE)"
# the test accounts are deleted through the linked project: a new worktree needs supabase/.temp/project-ref and pooler-url
npx supabase db query --linked "select 1 as ok" 2>/dev/null | grep -q '"ok": 1' || { say "STOPPED: supabase db query --linked doesn't work here, so test accounts couldn't be deleted"; exit 2; }
run() { env ONLY="$2" PAUSE_S=10 PROD_SITE=$S PREV_SITE=$PREV_SITE SCORES_BASE=$REF PROD_OUT=$OUT/$1 bash scripts/design-verify/prod.sh "$OUT/shots" > "$OUT/$1.out" 2>&1; }
res() { grep 'done ' "$OUT/$1/progress.txt" | grep $2 'exit 0' | awk '{print $3}'; }
run boot bootcheck; [ -n "$(res boot -v)" ] && { say "✗ bootcheck failed: nothing else ran"; exit 1; }
SEEN="house|contrast navcheck|states-shots home-shots shots tools-shots system youstates levelup"
HEARD="batch1 batch3c warmup-entries warmup-tracking listenwin picker glider-courses pageload modecheck scores stopcheck scores4b live livevq"
[ -n "$ONLY" ] && { SEEN=""; HEARD=$ONLY; } # finishing a run that was cut short: these suites only, one after the other
n=0; all=(boot); pids=(); IFS='|' read -ra L <<< "$SEEN"
for l in "${L[@]}"; do n=$((n+1)); run "seen$n" "$l" & pids+=($!); all+=("seen$n"); done
for p in "${pids[@]}"; do wait "$p"; done
again=$(for l in seen1 seen2 seen3; do [ -d "$OUT/$l" ] && res $l -v; done | tr '\n' ' '); again=${again% }
[ -n "$again" ] && { say "failed side by side, again alone: $again"; run again "$again"; all+=(again); }
run heard "$HEARD"; rc=$?; all+=(heard)
say "passed: $(for l in "${all[@]}"; do res "$l" -e; done | sort -u | wc -l | tr -d ' ') of $(echo "bootcheck ${SEEN//|/ } $HEARD" | wc -w | tr -d ' ')"
bads=$( { [ -d "$OUT/again" ] && res again -v; res heard -v; } | tr '\n' ' '); stop=$(grep -h STOPPED "$OUT"/*/progress.txt)
[ -n "$bads$stop" ] && say "✗ $bads $stop $(grep -h 'AB VERDICT' "$OUT/heard/progress.txt")"
say "ALL DONE (prod.sh's exit $rc) $OUT"; [ -z "$bads$stop" ] && [ $rc = 0 ]
