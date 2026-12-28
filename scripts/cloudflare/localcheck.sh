#!/bin/bash
# The page as Cloudflare Pages would serve it, checked on this Mac: stage.sh's folder served by `wrangler pages dev` on
# :8788, the LOCAL Supabase stack behind it (localBackend.js), then:
#   http   the page and its two scripts byte for byte, types and caching, sitecheck.sh, and no .env.local or .vercel
#   core   prod.sh's core run (bootcheck first), PROD_SITE = that server. scores, scores4b, live and youstates compare it with
#          the same commit served by the checks themselves, so any move is the host's. If scores4b or live fails, the A/B
#          runs by itself against the same files on a plain server (:8789). No pauses (they were for Vercel's challenge).
#          The suites that look (house, contrast, the shots, …) run in three lanes side by side; one that fails there runs
#          again alone, and that result counts. The suites that sing, listen or time run alone, one after the other.
# Under the run lock and caffeinate, silent. Logs: scripts/cloudflare/logs/<stamp>/.
# Usage: bash scripts/cloudflare/localcheck.sh [http|core]   (default both; ONLY="suite …" as prod.sh)
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "cloudflare $*" --limit-min 0 -- bash "$PWD/scripts/cloudflare/localcheck.sh" "$@"
REF=$(git rev-parse "${REF:-master}"); STEP=${1:-all}; S=http://localhost:8788/ PLAIN=http://localhost:8789/
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=$PWD/scripts/cloudflare/logs/$STAMP; mkdir -p "$OUT"
say() { echo "$(date -u +%T) $*" | tee -a "$OUT/progress.txt"; }
[ "$(curl -s -o /dev/null -m 10 -w '%{http_code}' http://127.0.0.1:54321/functions/v1/api/me)" = 401 ] || { say "STOPPED: the local stack's api doesn't answer"; exit 2; }
for p in 8788 8789; do lsof -ti tcp:$p -sTCP:LISTEN >/dev/null && { say "STOPPED: port $p is taken"; exit 2; }; done
TMP=$(mktemp -d); PIDS=()
trap 'for p in "${PIDS[@]}"; do pkill -TERM -P $p 2>/dev/null; kill $p 2>/dev/null; done; rm -rf "$TMP"' EXIT
bash scripts/cloudflare/stage.sh "$REF" "$TMP/site" || exit 1
(cd "$TMP" && WRANGLER_SEND_METRICS=false exec npx --yes wrangler@4.175.0 pages dev site --port 8788 --ip 127.0.0.1 --compatibility-date 2026-12-01 --show-interactive-dev-session=false > "$OUT/wrangler.log" 2>&1) & PIDS+=($!)
(cd "$TMP/site" && exec python3 -m http.server 8789 --bind 127.0.0.1 > "$OUT/plain.log" 2>&1) & PIDS+=($!)
for i in $(seq 1 60); do curl -s -o /dev/null -m 3 $S && break; sleep 1; done
say "commit $REF served by wrangler pages dev at $S"
bad=0; ok() { if [ "$2" = 0 ]; then say "✓ $1"; else say "✗ $1"; bad=1; fi; }
http() {
  local f t h
  for f in "" vocal-load.js vocal-load-store.js; do
    h=$(curl -s -D - -o "$TMP/got" "$S$f" | tr -d '\r')
    cmp -s "$TMP/got" "$TMP/site/${f:-index.html}"; ok "/$f: the same bytes as git" $?
    t=html; [ -n "$f" ] && t=javascript
    grep -qi "^content-type: [a-z]*/$t" <<< "$h"; ok "/$f: type $t" $?
    grep -qi '^cache-control: public, max-age=0, must-revalidate' <<< "$h" && grep -qi '^etag:' <<< "$h"; ok "/$f: revalidated on every load" $?
  done
  for f in .env.local .vercel/project.json .gitignore; do
    curl -s -o "$TMP/got" "$S$f"; [ ! -e "$TMP/site/$f" ] && ! grep -q 'VERCEL_\|projectId\|^\.env' "$TMP/got"; ok "/$f isn't served" $?; done
  bash scripts/sitecheck.sh $S >> "$OUT/progress.txt"; ok "sitecheck.sh passes on it" $?
}
[ "$STEP" = core ] || http
run() { # run <name> "<suites>": prod.sh on those suites, logs in $OUT/<name>
  env VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" PAUSE_S=0 ONLY="$2" PROD_SITE=$S PREV_SITE=$PLAIN SCORES_BASE=$REF PROD_OUT=$OUT/$1 \
    bash scripts/design-verify/prod.sh "$OUT/shots" > "$OUT/$1.out" 2>&1; }
passed() { grep 'done ' "$OUT/$1/progress.txt" | grep 'exit 0' | awk '{print $3}'; }
failed() { grep 'done ' "$OUT/$1/progress.txt" | grep -v 'exit 0' | awk '{print $3}'; }
SEEN="house|contrast navcheck|states-shots home-shots shots tools-shots system youstates levelup"
HEARD="bootcheck batch1 batch3c warmup-entries warmup-tracking listenwin picker glider-courses pageload modecheck scores stopcheck scores4b live livevq"
if [ "$STEP" != http ]; then
  if [ -n "$ONLY" ]; then HEARD=$ONLY; SEEN=""; fi
  n=0; lanes=(); pids=()
  IFS='|' read -ra L <<< "$SEEN"
  for l in "${L[@]}"; do n=$((n+1)); run "seen$n" "$l" & pids+=($!); lanes+=("seen$n"); done
  for p in "${pids[@]}"; do wait "$p"; done
  again=$(for l in "${lanes[@]}"; do failed "$l"; done | tr '\n' ' '); again=${again% }
  if [ -n "$again" ]; then say "failed side by side, again alone: $again"; run again "$again"; lanes+=(again); fi
  run heard "$HEARD"; rc=$?; lanes+=(heard) # scores4b or live: prod.sh's own A/B decides (its exit code)
  say "passed: $(for l in "${lanes[@]}"; do passed "$l"; done | sort -u | wc -l | tr -d ' ') of $(echo "${SEEN//|/ } $HEARD" | wc -w | tr -d ' ')"
  bads=$( { [ -d "$OUT/again" ] && failed again; failed heard; } | tr '\n' ' ')
  [ -n "$bads" ] && say "✗ failed: $bads $(grep -h 'AB VERDICT' "$OUT/heard/progress.txt")"
  { [ -z "$bads" ] && [ $rc = 0 ]; } || bad=1
fi
say "ALL DONE ($([ $bad = 0 ] && echo pass || echo "see the ✗ and the core list")) $OUT"
exit $bad
