#!/bin/bash
# Settling scores4b and live (user, 2026-12-02): three more runs of each on L's and K's deployments, alternating
# (L, K, L, K, L, K), in one session, paced (prod.sh's 60 s between suites, 2 min between deployments), each through
# prod.sh ONLY="scores4b live" with SCORES_BASE = K's build (1e6bafe) served locally. Every run deletes its test accounts.
# Real only if a value moves the same way in every L run and sits outside every K run (settle.js reads the logs).
# Logs: scripts/release-l/logs/settle-<stamp>/runs.txt (which prod-<stamp> directory is which).
cd "$(dirname "$0")/../.."
[ -z "$VOXCOACH_RUN_LOCK" ] && exec caffeinate -dimsu node scripts/runguard.js run --name "settle L/K" --limit-min 0 -- bash "$PWD/scripts/release-l/settle.sh" "$@"
unset VOX_BACKEND NODE_OPTIONS
L=https://deploy-alegra1122.vercel.app/; K=https://deploy-mqco91pvj-alegra1122.vercel.app/
BASE=1e6bafe3f615422f6f0334fcfef70a4c6622b1c5
OUT=$PWD/scripts/release-l/logs/settle-$(date -u +%Y-%m-%dT%H-%M-%S); mkdir -p "$OUT"
for i in 1 2 3; do for side in L K; do
  site=$L; [ $side = K ] && site=$K
  while pmset -g batt | grep -q "Battery Power"; do echo "$(date -u +%T) on battery: waiting" >> "$OUT/runs.txt"; sleep 60; done
  before=$(ls -d scripts/design-verify/logs/prod-* | sort | tail -1)
  echo "$(date -u +%T) start $side$i $site" >> "$OUT/runs.txt"
  env ONLY="scores4b live" PROD_SITE=$site SCORES_BASE=$BASE node scripts/runguard.js run --name "settle $side$i" --limit-min 90 -- bash scripts/design-verify/prod.sh "$OUT/shots" > "$OUT/$side$i.txt" 2>&1
  dir=$(ls -d scripts/design-verify/logs/prod-* | sort | tail -1)
  echo "$(date -u +%T) done  $side$i $dir $(grep -c 'exit 0' $dir/progress.txt)/2 pass" >> "$OUT/runs.txt"
  sleep 120
done; done
echo "$(date -u +%T) ALL DONE" >> "$OUT/runs.txt"
