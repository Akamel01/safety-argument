# Implementation Plan: AV safety case (structured safety argument)

**Branch**: `001-av-safety-case` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-av-safety-case/spec.md`. Migrated from `docs/i2p/j001-av-safety-case/plan.md`. ADRs: [0001-0024](../../docs/adr/). Challenge: `docs/i2p/j001-av-safety-case/challenge.md`.

## Summary
A public viewer of an illustrative GSN/CAE AV safety case at safety-argument.papyrus-ai.net. Guests read everything; the owner's control panel sits behind the Papyrus account. The collision-rate branch is backed by a reproducible hierarchical Bayesian run on public data. Every argument element traces to standard clauses (titles only) in a generated Standards view. Releases: **R1** public site, case, model, viewer and Standards view (P1+P2); **R2** owner panel, auth and draft (P3); **R3** an STPA slice.

The site is a static Next.js export on Workers static assets. A FastAPI service on the box sits behind its own tunnel. The API only writes job rows; a separate host worker builds and deploys, as road-digital-twin does (ADR 0010).

```mermaid
flowchart LR
  G[Guest] -->|static only| W[Workers static assets\nsafety-argument.papyrus-ai.net]
  O[Owner] --> W
  O -->|OAuth 2.1 + PKCE| P[Papyrus account\nSupabase Auth]
  O -->|Bearer JWT| A[FastAPI safety_api\nsafety-api.papyrus-ai.net\ntunnel 'safety']
  A -->|rows| D[(SQLite: runs, jobs, publications)]
  K[host worker safety_worker\nwritable clone, Node, wrangler, token] -->|polls jobs| D
  K -->|safetycase run / assemble, next build, wrangler deploy| W
```

## Technical Context

**Language/Version**: Python 3.12 (uv, package `safetycase`); TypeScript with Next.js static export (`web/`)

**Primary Dependencies**: PyMC, PyTensor, NumPy (pinned in `uv.lock`); FastAPI; jsonschema; gsn2x (MIT, conformance check); shadcn/Radix UI; wrangler

**Storage**: YAML and JSON files in git (`case.yaml`, `defeaters.yaml`, `inputs.yaml`, `data/`); SQLite for runs, jobs, publications; stored snapshots in `snapshots/<run_id>.json`

**Testing**: pytest (S1, S2; `slow` marker for model tests, box only); Playwright (chromium, webkit, firefox) with axe (S3); Lighthouse CI; gitleaks; osv-scanner; ruff, tsc, eslint

**Target Platform**: Guest: desktop and phone browsers, 320 to 1440 px (WCAG reflow; screenshots and journeys at 375 and 1280). Owner API and worker: Linux box in compose services

**Project Type**: web-service plus static web app plus CLI (`safetycase`)

**Performance Goals**: lab LCP <= 2.0 s, TBT <= 200 ms, CLS <= 0.1 (Lighthouse mobile preset, median of 3); model run <= 180 s on the box

**Constraints**: no model runs on the Mac; guests never reach the API; box root disk shared with Librarian production (hold heavy jobs under 10 GB free); public data only; no paid services

**Scale/Scope**: one fleet, three cities, three outcome levels (nine rate-ratio claims), four branches, 12 routes (R1: 8, including `/standards` and the claim page), one owner

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Constitution v1.0.0.

| Principle | How this plan satisfies it | Status |
|---|---|---|
| I. Honest Numbers | `source` on every input and `run_id` on every output enforced by `assemble` (FR-012); copy scan (FR-013); disclaimer on every page; hub CSV scan (FR-019) | Pass |
| II. Well-Formed Argument | `safetycase check` and gsn2x in the gate (FR-001 to FR-006); defeaters in `defeaters.yaml` (ADR 0016) | Pass |
| III. Claim Status and Model Ownership | status in module `case` per ADR 0009; model only in `safetycase/model/`, operator-reviewed; T2-style escalation for claims text, criterion, model (FACTORY) | Pass |
| IV. Standards Traceability | `x-std` in `data-model.md`, catalogue and `standards` snapshot section (FR-045 to FR-053); Standards view generated from the snapshot | Pass; three operator checks open (FR-051 to FR-053) |
| V. Test-First, One Gate | three seams; `scripts/gate.sh fast|full|slow`; walking-skeleton ticket 0 builds the gate first | Pending ticket 0 (gate script does not exist yet) |
| VI. Security and Privacy | JWT verify, owner-only, 401 and 403 cases, hash CSP, no cookies, gitleaks on `web/out`; threat model below | Pass |
| VII. Papyrus Identity | UI gate `matrix contrast tokens`; living-mark states only | Pass (UI gate exits 0) |
| VIII. Accessibility and Performance | axe in e2e, Lighthouse CI in the full gate, run-time test | Pass |
| IX. Reproducible Runs | `run_id` from parameters plus commit SHA (ADR 0015), `cores=1`, same-host rerun test | Pass |

Re-check after Phase 1 design (this file, `data-model.md`, `contracts/`): no new violations.

## Commands (the S1 seam)
- `safetycase check <path>`: schema and well-formedness of the case at a path (the worker exports a ref to a directory first) (FR-001 to FR-006). Fast.
- `safetycase run --params p.json`: the model only (slow, 180 s at 3 spreads and 300 s at 5, box only). Writes `results/<run_id>.json`.
- `safetycase assemble --results <file>`: case, inputs and a results file go in; the snapshot JSON comes out, and with `--walkthrough-out` the rendered walkthrough (generated at build time, gitignored, not published; the check of `docs/walkthrough.tmpl.md` always runs). Fast, no sampling. The Mac, CI and the web build use only this, with the committed baseline `data/runs/<baseline_run_id>.json`.
- `safetycase diff <refA> <refB>`: the draft diff (FR-042).

## Modules and interfaces
| Module | Responsibility | Interface (seam) | Paths |
|---|---|---|---|
| case | Load YAML, schema, GSN v3 link rules, orphans, cycles, roots; claim status (ADR 0009 as amended); ledger, m\|n, coverage; diff | `check`, `assemble`, `diff` (S1) | `safetycase/case/`, `schema/` |
| standards | Load the catalogue; resolve `x-std`; compute one coverage matrix per standard; level and edition markers | `check`, `assemble` (S1) | `safetycase/standards/`, `data/standards.yaml` |
| inputs | Sourced inputs and citations; SGO fixture extraction and dedup; VRU shares | used by `run` and `assemble` (S1) | `safetycase/inputs/`, `data/` |
| model | Hierarchical model per `docs/model-spec.md` (operator-owned); posteriors per spread; MCSE; miles needed (ADR 0013) | `run` (S1) | `safetycase/model/` |
| snapshot | Assemble the JSON contract (`schema/snapshot.schema.json`, its own ticket). Sections in `contracts/snapshot.md` | `assemble` (S1) | `safetycase/snapshot.py`, `schema/` |
| walkthrough | Render `docs/walkthrough.md` from `docs/walkthrough.tmpl.md` with snapshot references; check id coverage (FR-044) | `assemble` (S1) | `safetycase/walkthrough.py`, `docs/` |
| api | Owner endpoints; JWT verification (ADR 0012); writes job rows only, never runs subprocesses | HTTP (S2) | `safetycase/api/` |
| worker | Takes jobs: exports a ref, then `run`, `assemble`, `next build`, `wrangler deploy`; hash check; auto-rollback | job rows (S2 integration) | `safetycase/worker/`, `deploy/` |
| web | Static site: home, argument (GSN and CAE), claim, methodology, confidence, standards, sources; owner pages (R2) | built pages (S3) | `web/` |

## AC and FR homes
Tests keep the AC ids as cross-references; spec.md maps each to its FR or SC with `(was AC-n)`.
| ACs | Home | Checked by |
|---|---|---|
| AC-1 to 5, 7 to 11, 21 to 27, 44 | case | pytest (S1), fast gate |
| AC-6 | case | full gate: `gsn2x` check of the shipped case (research/09) |
| AC-12, 19, 20 | inputs, snapshot | pytest (S1); AC-20 is a repo scan |
| AC-13 | web | test scanning `web/copy/*.ts` |
| AC-14, 17, 18 | model, case | pytest (S1), fast gate: summaries T059, causes T069, miles T071 |
| AC-15, 16 | model | pytest `slow`, box only (recovery test for AC-15; same-host rerun for AC-16) |
| AC-28 to 35, 42 | web | Playwright on the preview build, three browsers, with axe |
| AC-40, 41, 43, 45 | web, api, worker | Playwright owner flow on preview: API with the test JWKS, a helper that mints owner tokens, `SAFETY_DEPLOY_CMD` stub instead of wrangler |
| AC-36 to 39, 41 | api, worker | pytest with FastAPI test client, local ES256 keys, test JWKS, stub deploy |
| AC-46 | web build | full gate: gitleaks on `web/out` |
| AC-47 | walkthrough | pytest (S1) |
| FR-054 | web build, gate | `csp_header_present`; gate fails on an inline script without a hash |
| FR-055, FR-060 | api | pytest with test JWKS (S2) |
| FR-057, FR-058 | worker, site publish | pytest with stubbed wrangler and gate status (S2 integration) |
| FR-059 | model, worker | pytest (S1 for the diagnostics rule; worker retry) |
| FR-061 | web | Playwright against the mock Papyrus server |
| FR-056 | worker, api, web | pytest (S1, S2); Playwright `owner-draft.no-release-tag` |
| FR-045 to FR-053 (new) | standards, snapshot, web | pytest (S1): unresolved id fails, level present, no "conforms"; Playwright: Standards view rows equal the snapshot |
| SC-007 to SC-009 | stage 11 | holdout judges and operator mock interview, in VERIFY.md |
| Non-functional | gate | Lighthouse CI (3 runs per page), axe, no Set-Cookie; security review at stages 09 and 11 |

## Project Structure

### Documentation (this feature)
```text
specs/001-av-safety-case/
├── plan.md              # This file
├── research.md          # Decision log with links to research/01-13
├── data-model.md        # case.yaml, defeaters.yaml, inputs, results, SQLite, snapshot sections
├── quickstart.md        # How to validate (gate commands)
├── contracts/
│   ├── api.md           # /v1 owner API
│   └── snapshot.md      # Snapshot top-level sections
└── tasks.md             # 199 tasks in 44 tickets (/speckit-tasks)
```

### Source Code (repository root)
```text
safetycase/              # Python package (uv)
├── case/  standards/  inputs/  model/  api/  worker/
├── snapshot.py  walkthrough.py  cli.py
schema/                  # case, defeaters, snapshot JSON Schemas
data/                    # inputs.yaml, standards.yaml, sgo-fixture.csv, runs/<run_id>.json
case.yaml  defeaters.yaml
web/                     # Next.js static export, copy/*.ts, owner pages (R2)
deploy/                  # compose services, wrangler config (T2 path)
tests/                   # unit (S1), integration (S2), e2e (S3 in web/)
scripts/                 # gate.sh, release.sh, file_tickets.py, check_ac_migration.py, ui_gate.py
docs/                    # adr/, model-spec.md, ui/, walkthrough.tmpl.md (walkthrough.md is generated, gitignored), i2p/
```

**Structure Decision**: web application plus a Python package, mirroring road-digital-twin (ADR 0010). The API and the worker are two compose services so the Cloudflare token never sits in the API container.

## Data model and migrations
See [data-model.md](data-model.md). Migrations are additive only. The worker copies the database file aside before migrating; restoring that copy loses newer runs, which can be reproduced from their parameters.

## Run identity (ADR 0015)
`run_id` = first 12 hex digits of sha256(canonical JSON of the parameters including the seed [sorted keys, no whitespace] + commit SHA of the ref). The commit SHA pins code, case and inputs together. Repeating a done run returns it (200). Repeating a failed run replaces it. Only runs on the latest release tag can be published. Publishing reuses stored results and never re-runs. Seed range [0, 2^31 - 1].

## API contracts
See [contracts/api.md](contracts/api.md) and [contracts/snapshot.md](contracts/snapshot.md).

## Authorization matrix
Owner means `sub == OWNER_SUB` (ADR 0012). The access table is in `CONTEXT.md`.

| Role | Resource | Allowed | Test |
|---|---|---|---|
| Anyone | `/healthz`, public pages | read | AC-34, `test_healthz_public` |
| Guest | other `/v1/*` | 401 | AC-36 |
| Signed-in non-owner | other `/v1/*` | 403 | AC-37 |
| Owner | runs, jobs, publish, draft | allow | AC-38 to 41, AC-45 |

## Threat model (STRIDE-lite)
Scope: the owner API targets OWASP ASVS 5.0 Level 1 (V2 authentication, V4 access control, V5 validation). Guest pages are static, with no server-side input (SC-014).

| Asset or boundary | Threat | Mitigation | Test or acceptance |
|---|---|---|---|
| Owner JWT | Spoofing | ES256 signature against the JWKS (cached 10 min; unreachable with no cached key fails closed, 503 `auth_unavailable`, FR-055); `iss`, `aud`, `exp` (60 s leeway), `client_id` allowlist (FR-035); reject other algs; one uniform 401 body; 415 and 413 on bad POST bodies (FR-060) | AC-36 (none, expired, bad signature, wrong iss/aud/client_id, HS256/none), `test_jwks_unavailable_fails_closed` |
| Owner role | Elevation | `sub == OWNER_SUB` on every route | AC-37 |
| Run parameters | DoS | Range validation; one run at a time (409); hard timeout 600 s kills the subprocess; restart marks orphans `failed: interrupted` | AC-38, `test_busy_returns_409`, `test_orphan_marked_failed` |
| Publish | Site tampering | Owner only; release-tag runs only; snapshot schema-validated before deploy; post-deploy hash check, auto-rollback on mismatch | AC-41, `test_publish_rejects_invalid_snapshot`, `test_publish_requires_release_run` |
| Cloudflare token | Disclosure | Only in the worker container, file mode 600, child-process environment only | `test_logs_contain_no_token`; compose review at the deploy ticket |
| Worker builds | Untrusted code | Builds only `git archive` exports of a fetched ref from `origin` into a temp directory; pinned Node and wrangler | `test_worker_exports_ref` |
| Owner token in browser | XSS theft | Full CSP in `_headers` with script hashes, owner pages always strict (FR-054, ADR 0018); token in memory (ADR 0017); no `dangerouslySetInnerHTML` (lint) | e2e `csp_header_present`; lint |
| Redirect | Open redirect | `next` limited to the site origin | AC-43 |
| Client bundle | Secret leak | Only public `NEXT_PUBLIC_*` values | AC-46 |
| Box | DoS on Librarian | Guests never reach the box; `cpus` and `mem_limit` on both containers | AC-34; compose review |
| API | 401 noise | Cloudflare rate-limiting rule (operator approves) | accepted: config, checked at release |
| Logs | Repudiation | Each run, publish and rollback logs `sub`, run_id and commit SHA | `test_audit_line_per_job` |

## Personal-data inventory
| Field | Purpose | Retention | Deletion | Logged? |
|---|---|---|---|---|
| owner `sub` (UUID) | authz, audit | project life | delete `runs.db` | UUID only |
| access token | per request | not stored server-side | n/a | no |

## Environments, deploy and rollback
- **R1 release:** `scripts/release.sh <tag>` on the box exports the tag, runs the model there, assembles, builds, deploys and verifies; the gate result is read from the GitHub check-runs of the tag commit; the hash is recorded by `/snapshot.sha256` and `deploy/releases.log`.
- **dev:** Mac; `check`, `assemble`, fast pytest, `next dev`. No model runs.
- **CI:** GitHub Actions (public repo) runs the full gate except `slow`. If Actions is refused, the box runs it.
- **box:** `slow` model tests, preview, production API and worker.
- **production:** Workers static assets, Worker `safety-argument`, custom domain `safety-argument.papyrus-ai.net`, deployed in R1 by `scripts/release.sh <tag>` on the box and in R2 by the worker (both use `safetycase site`). API and worker are compose services `safety_api` and `safety_worker` behind tunnel `safety`, CNAME `safety-api` (operator approves). Librarian's `sme_*` is never touched.
- **Rollback:** `wrangler rollback` for the site, also automatic on a hash mismatch. Earlier snapshots stay in `snapshots/`. API: previous image tag.

## Observability
JSON logs: route, status, run_id, sub UUID; never tokens. Jobs keep `log_tail` and `error`. Health: `/v1/healthz`. After each publish the live `snapshot.json` sha256 must equal the recorded one, else auto-rollback.

## Walking skeleton (ticket 0)
uv package `safetycase` with `check` and `assemble` on a 3-node toy case and a toy results file, emitting `snapshot.json`. A Next.js static page lists its claims. `scripts/gate.sh fast` runs ruff, pytest (not `slow`), tsc and eslint. `scripts/gate.sh full` adds gitleaks, osv-scanner, `next build`, Playwright with axe and Lighthouse. `scripts/gate.sh slow` runs the model tests on the box. The Actions workflow runs `full`.

## Risks
| Risk | Likelihood | Impact | Response |
|---|---|---|---|
| Data cells missing per city x outcome | medium | scope of 9 claims | research/06; shrink via an ADR |
| gsn2x rejects our keys or lacks dialectic | medium | FR-006 | research/09; strip-export fallback |
| PyMC determinism | medium | SC-002 | same host, cores=1 (research/11) |
| Papyrus OAuth path unsupported or slow | medium | R2 | research/08; R1 ships independently |
| UL 4600 numbering from the 2019 draft | high | interview risk | operator checks the free Digital View; edition marker until then (FR-051) |
| Paywalled standards only at `TOC` or `SECONDARY` | high | wrong clause in an interview | level label on every row; operator checks (`OP`) before R1 |

## Complexity Tracking
No constitution violations. Two compose services (API and worker) are not a violation: they keep the deploy token out of the API container (challenge T3).
