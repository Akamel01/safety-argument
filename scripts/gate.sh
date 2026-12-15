#!/usr/bin/env bash
# The one gate (Constitution V). Usage: scripts/gate.sh fast|full|slow
#   fast  ruff, pytest (not slow), tsc, eslint
#   full  fast + gitleaks (repo, history, web/out), osv-scanner (HIGH/CRITICAL), UI gate (matrix, contrast, tokens), gsn2x, assemble, next build (prototype), Playwright, plain next build without the state switch or the gallery route, deploy stub
#   slow  pytest -m slow; first needs >= 10 GB free on / (box only)
# The Lighthouse step runs `lhci autorun` (@lhci/cli pinned in web/package.json) on the plain build in web/out against lighthouserc.json
# (3 runs per page, mobile preset, LCP <= 2.0 s, TBT <= 200 ms, CLS <= 0.1). Chrome comes from the Playwright install (CHROME_PATH).
# gsn2x check command (research/09, pinned release v4.3.1, exit 1 on errors, warnings pass):
#   gsn2x -c case.yaml
# Install: pre-built binary from github.com/jonasthewolf/gsn2x/releases/tag/v4.3.1 (CI does this in gate.yml).
# GATE_SKIP="step1 step2" skips named steps loudly (local use only, e.g. a tool not installed); CI never sets it.
# Every step prints its name and exit code; the script exits non-zero if any step failed.
# `set -u` only, no `-e`: every step runs and reports, and the failures are collected and returned at the end.
set -u
if [ -n "${CI:-}" ] && [ -n "${GATE_SKIP:-}" ]; then
  echo "gate: GATE_SKIP is not allowed when CI is set" >&2
  exit 2
fi
cd "$(dirname "$0")/.."
mode=${1:-}
failed=()

step() { # step <name> <command...>
  local name=$1; shift
  if [[ " ${GATE_SKIP:-} " == *" $name "* ]]; then echo "== $name: SKIPPED (GATE_SKIP)"; return; fi
  echo "== $name"
  "$@"
  local rc=$?
  echo "-- $name: exit $rc"
  [ $rc -eq 0 ] || failed+=("$name")
}

fast() {
  step ruff uv run ruff check .
  step pytest uv run pytest -q
  step tsc npm --prefix web run tsc
  step eslint npm --prefix web run lint
}

full() {
  fast
  step gitleaks-repo gitleaks dir . --config .gitleaks.toml --no-banner
  step gitleaks-history gitleaks git . --config .gitleaks.toml --no-banner
  step osv python3 -I scripts/osv_gate.py
  step hubcsv python3 -I scripts/check_no_hub_csv.py
  step ui python3 -I scripts/ui_gate.py --root . --papyrus matrix contrast tokens
  step gsn2x gsn2x -c case.yaml
  step assemble uv run safetycase assemble --results tests/fixtures/toy-results.json --out web/data/snapshot.json
  step snapshot-public bash -c 'mkdir -p web/public && cp web/data/snapshot.json web/public/snapshot.json'
  # TODO(T077): the prototype switch is built only for the Playwright run; when the screen tickets replace the fixtures, switch back to a plain build here.
  step next-build npm --prefix web run build:proto
  step gitleaks-out gitleaks dir web/out --config .gitleaks.toml --no-banner
  step playwright bash -c 'cd web && npx playwright test'
  # a plain build must carry no ?state= switch and no /gallery route (T037); it also becomes the output the deploy stub ships
  step plain-build bash -c 'npm --prefix web run build && ! grep -rl "Prototype states for" web/out && ! grep -rl "Primitives gallery" web/out && ! test -e web/out/gallery'
  step static-site python3 -I scripts/check_static_site.py web/out
  # T129 (ticket 29): secrets scan and CSP headers on the plain build that ships (react/no-danger runs in fast via eslint)
  step gitleaks-out-plain gitleaks dir web/out --config .gitleaks.toml --no-banner
  step csp bash -c 'cd web && npx playwright test --project=chromium-desktop tests/e2e/csp.spec.ts tests/e2e/bundle-secrets.spec.ts'
  # T087-T091 specs against the plain build already in web/out (playwright serves out as-is); chromium only, no rebuild
  step plain-e2e bash -c 'cd web && npx playwright test --project=chromium-desktop --project=chromium-mobile tests/e2e/j2-phone.spec.ts tests/e2e/static-only.spec.ts tests/e2e/box-down.spec.ts'
  # T120, T121, T123 (ticket 28): axe and tab order, journey step counts, 320 px reflow, on the plain build, in every browser project
  step plain-r1 bash -c 'cd web && npx playwright test tests/e2e/a11y-all.spec.ts tests/e2e/journeys-r1.spec.ts tests/e2e/reflow.spec.ts'
  step deploy-stub deploy/stub-deploy.sh web/out
  step lighthouse bash -c 'CHROME_PATH=$(cd web && node -p "require(\"@playwright/test\").chromium.executablePath()") npm --prefix web exec -- lhci autorun --config=lighthouserc.json' 
}

slow() {
  step disk bash -c 'df -Pk / | awk "NR==2 { exit (\$4 / 1048576 < 10) }"'
  # exit 5 = no slow tests collected yet
  step pytest-slow bash -c 'uv run pytest -q -m slow -o addopts=; rc=$?; [ $rc -eq 5 ] && rc=0; exit $rc'
}

case $mode in
  fast) fast ;;
  full) full ;;
  slow) slow ;;
  *) echo "usage: $0 fast|full|slow" >&2; exit 2 ;;
esac

if [ ${#failed[@]} -gt 0 ]; then echo "GATE $mode FAILED: ${failed[*]}"; exit 1; fi
echo "GATE $mode OK"
