#!/usr/bin/env bash
# Assemble the snapshot, then build the static site (T075; ADR 0011, 0015).
# Usage: scripts/build-site.sh [results.json]
# Default results: the committed baseline data/runs/<baseline_run_id>.json. It is for development and CI only and is
# never published (FR-063); the release script passes the results of the run it just made. A failed run makes
# `assemble` exit non-zero, so nothing is written and no build starts (FR-059).
set -eu
cd "$(dirname "$0")/.."
results=${1:-$(ls data/runs/*.json | head -n 1)}
uv run safetycase assemble --results "$results" --out web/data/snapshot.json
mkdir -p web/public
cp web/data/snapshot.json web/public/snapshot.json
npm --prefix web run build
