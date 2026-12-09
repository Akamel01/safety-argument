# Quickstart: validate the AV safety case

Run from the repo root. Commands marked (pending) need ticket 0, which builds `scripts/gate.sh` and the `safetycase` package; they do not exist yet. The Mac runs no model: use `assemble`, not `run`.

## Now (docs and UI)
```sh
# every AC id from the old spec appears exactly once as (was AC-n) in spec.md
python3 -I scripts/check_ac_migration.py

# UI gate: matrix states, contrast pairs, token files, living-mark names
python3 -I ~/.claude/skills/idea-to-production/_templates/repo/ui/ui_gate.py --root . --papyrus matrix contrast tokens
```
Expected: `OK: 47 AC ids, each exactly once as (was AC-n)`, and `matrix: pass`, `contrast: pass`, `tokens: pass`, exit 0.

## Gate (from docs/i2p/FACTORY.md; pending ticket 0)
```sh
scripts/gate.sh fast   # ruff, pytest (not slow), tsc, eslint
scripts/gate.sh full   # fast + gitleaks, osv-scanner, assemble, next build, Playwright with axe, Lighthouse
scripts/gate.sh slow   # model tests, on the box only
```
CI path: GitHub Actions runs `full`; if refused, the orchestrator runs it on the box.

## S1: build command (pending)
```sh
safetycase check case.yaml                               # well-formedness, FR-001 to FR-006, FR-046
safetycase assemble --results data/runs/<baseline>.json # snapshot.json, walkthrough
safetycase diff <releaseTag> main                       # draft diff, FR-042
npx gsn2x -c case.yaml                                  # zero errors, FR-006 (exact command per research/09)
scripts/release.sh <tag>                                # R1 publish on the box (FR-063); refuses without a tag or a green gate
```

## S2 and S3 (pending)
```sh
pytest tests/api                       # auth, ranges, runs, publish with test JWKS and stub deploy
(cd web && npm run build && npx playwright test)   # journeys at 1280x800 and 375x667, axe
```

## Smoke checks after R1
1. Open `/` at 375x667: headline, top-claim status, results line and disclaimer in the first viewport (FR-028).
2. Open `/standards`: one matrix per standard; every row shows a level; no "conforms to" anywhere (FR-048, FR-049).
3. Stop the API: the site still serves (SC-004).
4. `df -h /` on the box shows more than 10 GB free before any `slow` run.
