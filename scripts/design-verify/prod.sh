#!/bin/bash
# Phase 1, section F: the checks on production after the deploy, one at a time, paced (60 s between suites; Vercel
# challenges ~35 headless sessions in ~10 min). Test accounts are deleted by each script (track()).
# Logs: scripts/design-verify/logs/prod-<stamp>/; production shots go to <scratchpad or tmp>/voxcoach-shots-prod.
# Usage: [ONLY="house contrast …"] bash scripts/design-verify/prod.sh [shots out dir]   (phase 2 added house, batch3c,
#   listenwin, picker and states-shots: the singing states and the motion at 390, Light and Dark; phase 3 added cv-p9,
#   cv-p10 and home-shots: Home in the 7 seeded states and the Coach tab at 390, Light and Dark; phase 4a added
#   modecheck, scores (the previous production master served locally vs the site, SCORES_BASE, default the first parent
#   of the last merge) and stopcheck, and made the run survive a dropped connection:
#   - before each suite the site and Supabase must answer (one request each, 10 s; a 5xx or no answer fails): on a failure
#     wait 60 s and retry, up to 5 times; still failing → the run stops with "STOPPED: … unreachable" in progress.txt
#   phase 4b added scores4b (the 4b take tools), live (Register Coach, Live Feedback, Resonance, SCORES_BASE vs the
#   site), navcheck, livevq and tools-shots (the 4b tools at 390 and 1280, Light and Dark); phase 5a made the choir
#   group, opt-in (ONLY="choir", WITH_CHOIR=1 for everything plus the group, or by name: cv-desc … cv-yc): every Choir
#   World script, with its own test account. Required for phases 5, 6 and 10 (with choirregress.sh, the choir gate)
#   - each suite has a limit of 3× its usual minutes (the number after its name), 45 min at most (house takes ~33 since phase 5); one that hits it is
#     stopped and logged "timed out", and the run carries on)
#   the splash hotfix (2026-11-05) added bootcheck, first: the page starts with no error and the splash hidden in 5 s, in each
#   startup state (bootcheck.js). It runs in every phase's checks too.
#   phase 7 (2026-11-08): house and contrast cover the six phase 6 tools; measured on production 2026-11-08 house 46 min
#   (also 46 in checks6), contrast 42 min, so their limit is 1.5× that (house 69, contrast 63), 75 min at most; prod.sh's
#   old 45 / 30 min limits cut both off on the phase 6 deploy. youstates (phase 7's gate): SCORES_BASE served locally vs the site.
#   scores4b and live are ADVISORY on production (user, 2026-12-03): one run each, no rerun; any failure of either starts the
#   paired A/B by itself, after the other suites: the failed check(s) on the new deployment (this run's site) and on the
#   previous one (PREV_SITE, the rollback target's URL: required), alternating new, previous ×3, same SCORES_BASE, each a
#   nested prod.sh run in $OUT/ab-N1 … ab-P3; then settle.js (this run + N1–N3 as new, P1–P3 as previous) applies the
#   rule: a value that moved the same way (the check's own ✗) in every new run and sits outside every previous run is
#   REAL → "AB VERDICT REAL" in progress.txt and exit 3 (stop and report); anything else → "AB VERDICT NOISE" (exit 0).
#   No PREV_SITE when the A/B is needed → "AB NEEDED" and exit 4.
cd "$(dirname "$0")/../.."
P=${PROD_SITE:-$(cat PROD_URL)} # PROD_SITE: another deployment (the rollback rule, same-run comparison)
STAMP=$(date -u +%Y-%m-%dT%H-%M-%S); OUT=${PROD_OUT:-scripts/design-verify/logs/prod-$STAMP}; mkdir -p "$OUT" # PROD_OUT: the A/B's nested runs
SHOTS=${1:-${TMPDIR:-/tmp}/voxcoach-shots-prod}
SB=https://ccharikhpeqtzpobarxi.supabase.co
SCORES_BASE=${SCORES_BASE:-$(git log --merges -1 --format=%P | cut -d' ' -f1)}
SUITES=(
  "bootcheck|2|env DV_URL=$P node scripts/design-verify/bootcheck.js"
  "house|46|env DV_URL=$P node scripts/design-verify/house.js"
  "system|1|env DV_URL=$P node scripts/design-verify/system.js"
  "contrast|42|env DV_URL=$P node scripts/design-verify/contrast.js --json $OUT/contrast-prod.json"
  "batch1|16|node scripts/vocal-load-verify/batch1.js $P"
  "batch3c|4|node scripts/vocal-load-verify/batch3c.js $P"
  "warmup-entries|17|node scripts/warmup-verify/entries.js $P"
  "warmup-tracking|3|node scripts/warmup-verify/tracking.js $P"
  "levelup|1|node scripts/levelup-verify/levelup.js $P"
  "listenwin|2|env LW_URL=$P node scripts/vq-verify/listenwin.js"
  "picker|2|env PK_URL=$P node scripts/vq-verify/picker.js"
  "glider-courses|5|node scripts/glider-verify/courses.js $P"
  "pageload|5|env PL_LOADS=10 PL_URL=$P node scripts/vq-verify/pageload.js"
  "states-shots|3|env DV_URL=$P node scripts/design-verify/shots.js --states-only --sizes 390 --out $SHOTS-states"
  "home-shots|2|env DV_URL=$P node scripts/design-verify/shots.js --home-only --sizes 390 --out $SHOTS-home"
  "shots|10|env DV_URL=$P node scripts/design-verify/shots.js --panels home,train-hub,songs-hub,arcade,you-hub --sizes 390 --no-extras --out $SHOTS"
  "modecheck|3|env MC_URL=$P node scripts/audio-verify/modecheck.js"
  "scores|17|node scripts/design-verify/scores.js --base $SCORES_BASE --branch-url $P"
  "stopcheck|7|env DV_URL=$P node scripts/design-verify/stopcheck.js"
  "scores4b|22|node scripts/design-verify/scores.js --base $SCORES_BASE --branch-url $P --tools onetake,mirror,rhythm,registerdrills,vibrato,voicequality,emotionmode"
  "live|7|node scripts/design-verify/live.js --base $SCORES_BASE --branch-url $P --runs 3 --at 4100,5100,7100"
  "youstates|2|node scripts/design-verify/youstates.js --base $SCORES_BASE --branch-url $P"
  "navcheck|2|env DV_URL=$P node scripts/design-verify/navcheck.js"
  "livevq|3|node scripts/vq-verify/livevq.js $P"
  "tools-shots|20|env DV_URL=$P node scripts/design-verify/shots.js --tools-only --set 4b --out $SHOTS-tools"
  # the choir group (phase 5a): every Choir World script, each signs up and deletes its own test account
  "cv-desc|1|node scripts/choir-verify/desc.js $P"
  "cv-shot|1|node scripts/choir-verify/shot.js $P"
  "cv-verify|2|node scripts/choir-verify/verify.js all $P"
  "cv-fix|2|node scripts/choir-verify/fix.js $P"
  "cv-s6fr|1|node scripts/choir-verify/s6fr.js $P"
  "cv-live|1|node scripts/choir-verify/live.js $P"
  "cv-live5|2|node scripts/choir-verify/live5.js $P"
  "cv-live6|2|node scripts/choir-verify/live6.js $P"
  "cv-live7|2|node scripts/choir-verify/live7.js $P"
  "cv-live9|2|node scripts/choir-verify/live9.js $P"
  "cv-modalz|1|node scripts/choir-verify/modalz.js $P"
  "cv-p5|5|node scripts/choir-verify/p5.js all $P"
  "cv-p7|3|node scripts/choir-verify/p7.js all $P"
  "cv-p7signed|3|node scripts/choir-verify/p7signed.js $P"
  "cv-p8|6|node scripts/choir-verify/p8.js all $P"
  "cv-p9|10|node scripts/choir-verify/p9.js $P"
  "cv-p10|11|node scripts/choir-verify/p10.js all $P"
  "cv-paywall|1|node scripts/choir-verify/paywall.js $P"
  "cv-peaks|4|node scripts/choir-verify/peaks.js $P"
  "cv-timing|2|node scripts/choir-verify/timing.js $P"
  "cv-yc|7|node scripts/choir-verify/yc.js $P"
)
reachable() { local u c; for u in "$P" "$SB/auth/v1/health"; do
  c=$(curl -s -o /dev/null -m 10 -w '%{http_code}' "$u"); [[ $c =~ ^[1-4][0-9][0-9]$ ]] || { echo "$u → ${c:-no answer}"; return 1; }; done; }
CHOIR="cv-desc cv-shot cv-verify cv-fix cv-s6fr cv-live cv-live5 cv-live6 cv-live7 cv-live9 cv-modalz cv-p5 cv-p7 cv-p7signed cv-p8 cv-p9 cv-p10 cv-paywall cv-peaks cv-timing cv-yc"
ONLY=$(echo " $ONLY " | sed "s/ choir / $CHOIR /") # ONLY="choir": the choir group
ONLY=${ONLY# }; ONLY=${ONLY% }
for s in "${SUITES[@]}"; do
  name=${s%%|*}; rest=${s#*|}; usual=${rest%%|*}; cmd=${rest#*|}
  if [ -n "$ONLY" ]; then case " $ONLY " in *" $name "*) ;; *) continue;; esac; fi
  case $name in cv-*) [ -z "$ONLY" ] && [ -z "$WITH_CHOIR" ] && continue;; esac # the choir group is opt-in
  tries=0; while ! why=$(reachable); do
    tries=$((tries+1)); echo "$(date -u +%H:%M:%S) unreachable before $name ($why), try $tries of 5" >> "$OUT/progress.txt"
    if [ $tries -ge 5 ]; then echo "$(date -u +%H:%M:%S) STOPPED: the site or Supabase unreachable 5 times before $name" >> "$OUT/progress.txt"; exit 2; fi
    sleep 60; done
  case $name in
    house|contrast) limit=$(( (usual * 3 + 1) / 2 )); [ $limit -gt 75 ] && limit=75;; # 1.5× their measured time, 75 min at most
    *) limit=$(( usual * 3 )); [ $limit -gt 45 ] && limit=45;;
  esac
  t0=$(date +%s); echo "$(date -u +%H:%M:%S) start $name (limit $limit min)" >> "$OUT/progress.txt"
  $cmd > "$OUT/$name.log" 2>&1 & pid=$!
  ( sleep $(( limit * 60 )); kill -0 $pid 2>/dev/null && touch "$OUT/.timedout-$name" && kill -TERM $pid; sleep 10; kill -KILL $pid 2>/dev/null ) & dog=$!
  wait $pid; rc=$?; kill $dog 2>/dev/null; wait $dog 2>/dev/null
  if [ -f "$OUT/.timedout-$name" ]; then rm -f "$OUT/.timedout-$name"; res="timed out after $limit min"; else res="exit $rc"; fi
  echo "$(date -u +%H:%M:%S) done  $name $res ($(( ($(date +%s)-t0)/60 )) min)" >> "$OUT/progress.txt"
  case $name in scores4b|live) [ "$res" = "exit 0" ] || ABFAIL="$ABFAIL $name";; esac # advisory: the A/B decides
  sleep "${PAUSE_S:-60}" # PAUSE_S=0: a local server (scripts/cloudflare/localcheck.sh)
done
if [ -n "$ABFAIL" ] && [ -z "$AB_INNER" ]; then # the paired A/B (scores4b, live): new vs previous deployment, 3 each
  ABFAIL=${ABFAIL# }
  if [ -z "$PREV_SITE" ]; then echo "$(date -u +%H:%M:%S) AB NEEDED for $ABFAIL: set PREV_SITE (the previous deployment's URL) and run the A/B" >> "$OUT/progress.txt"; echo "$(date -u +%H:%M:%S) ALL DONE" >> "$OUT/progress.txt"; exit 4; fi
  echo "$(date -u +%H:%M:%S) AB start: $ABFAIL failed; new $P vs previous $PREV_SITE, alternating, 3 each" >> "$OUT/progress.txt"
  set_args=("N:$OUT")
  for i in 1 2 3; do for side in N P; do
    site=$P; [ $side = P ] && site=$PREV_SITE
    env AB_INNER=1 ONLY="$ABFAIL" PROD_SITE=$site SCORES_BASE=$SCORES_BASE PROD_OUT=$OUT/ab-$side$i bash scripts/design-verify/prod.sh "$SHOTS-ab" > /dev/null 2>&1
    echo "$(date -u +%H:%M:%S) AB $side$i ($site): $(grep -E 'done  ' "$OUT/ab-$side$i/progress.txt" | sed 's/.*done  //' | tr '\n' ';')" >> "$OUT/progress.txt"
    set_args+=("$side:$OUT/ab-$side$i")
  done; done
  node scripts/design-verify/settle.js "${set_args[@]}" --json "$OUT/ab-settle.json" > "$OUT/ab-settle.txt" 2>&1; v=$?
  case $v in
    0) echo "$(date -u +%H:%M:%S) AB VERDICT NOISE ($ABFAIL; settle.js: ab-settle.txt)" >> "$OUT/progress.txt";;
    3) echo "$(date -u +%H:%M:%S) AB VERDICT REAL: $(grep -m1 '^REAL' "$OUT/ab-settle.txt" | sed 's/.*: //') value(s) (ab-settle.txt): STOP AND REPORT" >> "$OUT/progress.txt";;
    *) echo "$(date -u +%H:%M:%S) AB settle.js failed (exit $v; ab-settle.txt)" >> "$OUT/progress.txt";;
  esac
  echo "$(date -u +%H:%M:%S) ALL DONE" >> "$OUT/progress.txt"; exit $v
fi
echo "$(date -u +%H:%M:%S) ALL DONE" >> "$OUT/progress.txt"
