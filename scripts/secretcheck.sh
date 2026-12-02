#!/bin/bash
# usage: secretcheck.sh <git-diff-range>   e.g. origin/fix/me404..HEAD
cd "$(dirname "$0")/.."
git diff "$@" | grep -E '^\+' | grep -nE "eyJ[A-Za-z0-9_-]{20,}\.|sb_secret_|super-secret-jwt|service_role_key|SERVICE_ROLE_KEY=|sk_(live|test)_|BEGIN [A-Z ]*PRIVATE|ghp_|whsec_|S3_PROTOCOL_ACCESS|Bearer [A-Za-z0-9]{12}|password[\"' ]*[:=] *[\"'][^\"']{6,}" | cut -c1-160 | head
echo "scan done"
git diff --name-only "$@" | grep -iE '\.env|secret|credential|\.pem|\.key$'
echo "(files above: none = ok)"
