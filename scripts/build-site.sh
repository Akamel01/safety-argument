#!/usr/bin/env bash
# Assemble the snapshot, then build the static site (T075; ADR 0011, 0015).
# Usage: [RELEASE=<tag>] scripts/build-site.sh [results.json]
# Default results: the committed baseline named in data/runs/BASELINE (a run id). It is for development and CI only and
# is never published (FR-063); the release script passes the results of the run it just made, and RELEASE=<tag>
# (an exported tag has no .git, so `assemble` cannot find the tag itself). A failed run makes `assemble` exit non-zero,
# so nothing is written and no build starts (FR-059).
set -eu
cd "$(dirname "$0")/.."
results=${1:-data/runs/$(tr -d '[:space:]' < data/runs/BASELINE).json}
uv run safetycase assemble --results "$results" --out web/data/snapshot.json --walkthrough-out docs/walkthrough.md ${RELEASE:+--release "$RELEASE"}
mkdir -p web/public
cp web/data/snapshot.json web/public/snapshot.json
npm --prefix web run build
