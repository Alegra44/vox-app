#!/bin/bash
# Uploads master's deploy/ to Cloudflare Pages (production). The USER runs it, as a ! line. A deploy needs the user's go-ahead every time: without "go"
# this only shows what would be uploaded. Needs `wrangler login` (HANDOFF.md, "Moving the front end to Cloudflare Pages").
# Usage: bash scripts/cloudflare/deploy.sh [go]      (REF=<commit>, default master; PROJECT, default voxcoach)
set -euo pipefail
cd "$(dirname "$0")/../.."
REF=$(git rev-parse "${REF:-master}"); PROJECT=${PROJECT:-voxcoach}
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
echo "commit $(git log -1 --format='%h %s' "$REF" | cut -c1-100)"
bash scripts/cloudflare/stage.sh "$REF" "$TMP/site"
[ "${1:-}" = go ] || { echo "dry run: nothing uploaded (project $PROJECT). Add \"go\" to deploy."; exit 0; }
cd "$TMP" # away from the repo: wrangler uploads a functions/ folder it finds where it runs
WRANGLER_SEND_METRICS=false npx --yes wrangler@4.175.0 pages deploy site --project-name "$PROJECT" --branch master --commit-hash "$REF" --commit-dirty=true
