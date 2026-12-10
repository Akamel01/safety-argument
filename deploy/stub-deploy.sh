#!/usr/bin/env bash
# Stub deploy (T196). Usage: deploy/stub-deploy.sh [out_dir]   (default web/out)
# Copies out_dir to a temp dir, runs the deploy command against it, records sha256 of
# snapshot.json in <temp>/snapshot.sha256 and prints it as the last stdout line.
# SAFETY_DEPLOY_CMD overrides the command (run with the temp dir as $1 and cwd).
# Default is a wrangler dry run: needs no token and uploads nothing. The real deploy is ticket 29.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
src=${1:-$root/web/out}
[ -f "$src/snapshot.json" ] || { echo "stub-deploy: $src/snapshot.json missing" >&2; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R "$src/." "$tmp/"
if [ -n "${SAFETY_DEPLOY_CMD:-}" ]; then
  (cd "$tmp" && bash -c "$SAFETY_DEPLOY_CMD" _ "$tmp") >&2
else
  (cd "$root/web" && WRANGLER_SEND_METRICS=false npx --no-install wrangler deploy --dry-run --assets "$tmp") >&2
fi
hash=$(shasum -a 256 "$tmp/snapshot.json" | cut -d' ' -f1)
echo "$hash" > "$tmp/snapshot.sha256"
echo "$hash"
