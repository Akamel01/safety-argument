# Plan: AV safety case (structured safety argument)

Spec: [spec.md](spec.md) · ADRs: [0001–0015](../../adr/) · Challenge: [challenge.md](challenge.md) · Map: n/a (the way is clear from the grilling)

## Destination
A public viewer of an illustrative GSN/CAE AV safety case, live at safety-argument.papyrus-ai.net. Guests read everything; the owner's control panel sits behind the Papyrus account. The collision-rate branch is backed by a reproducible hierarchical Bayesian run on public data. All gates green, all journeys passing. Delivered in two releases (operator, 2026-12-08, challenge T11): **R1** the public site, **R2** the owner panel, auth and draft.

## Architecture sketch
This copies road-digital-twin's production shape (ADR 0010). The site is a static Next.js export on Workers static assets. A FastAPI service on the box sits behind its own tunnel. The API only writes job rows; a separate **host worker** builds and deploys, as the twin does.

```mermaid
flowchart LR
  G[Guest] -->|static only| W[Workers static assets\nsafety-argument.papyrus-ai.net]
  O[Owner] --> W
  O -->|sign-in, pending research/08| P[Papyrus account\nSupabase Auth]
  O -->|Bearer JWT| A[FastAPI safety_api\nsafety-api.papyrus-ai.net\ntunnel 'safety']
  A -->|rows| D[(SQLite: runs, jobs, publications)]
  K[host worker safety_worker\nwritable clone, Node, wrangler, token] -->|polls jobs| D
  K -->|safetycase run / assemble, next build, wrangler deploy| W
```

## Commands (the S1 seam)
- `safetycase check <ref>`: schema and well-formedness only (AC-1–6). Fast.
- `safetycase run --params p.json`: the model only (slow, 120 s budget, box only). Writes `results/<run_id>.json`.
- `safetycase assemble --results <file>`: case, inputs and a results file go in; the snapshot JSON and rendered walkthrough come out. Fast, with no sampling. The Mac, CI and the web build use only this, with the committed baseline `data/runs/<baseline_run_id>.json`.
- `safetycase diff <refA> <refB>`: the draft diff (AC-44).

## Modules and interfaces
| Module | Responsibility | Interface (seam) | Paths |
|---|---|---|---|
| case | Load the YAML, schema, GSN v3 link rules, orphans, cycles and roots; claim status (ADR 0009 as amended by challenge T4); ledger, m\|n, coverage; diff | `check`, `assemble`, `diff` (S1) | `safetycase/case/`, `schema/` |
| inputs | Load sourced inputs and their citations; SGO fixture extraction and dedup; VRU shares | used by `run` and `assemble` (S1) | `safetycase/inputs/`, `data/` |
| model | The hierarchical model per `docs/model-spec.md` (operator-owned, challenge T7); posteriors per spread; MCSE; miles needed (ADR 0013) | `run` (S1) | `safetycase/model/` |
| snapshot | Assemble the JSON contract (`schema/snapshot.schema.json`, its own ticket, challenge T6). Top level: `meta` (run_id, release, sources), `elements`, `claims` (status, leaf results), `branches` (m\|n, defeater coverage), `ledger`, `coverage`, `odd` | `assemble` (S1) | `safetycase/snapshot.py`, `schema/` |
| walkthrough | Render `docs/walkthrough.md` from `docs/walkthrough.tmpl.md` with snapshot references; check coverage of ids (AC-47) | `assemble` (S1) | `safetycase/walkthrough.py`, `docs/` |
| api | Owner endpoints; JWT verification (ADR 0012); writes job rows only, never runs subprocesses | HTTP (S2) | `safetycase/api/` |
| worker | Picks up jobs: exports a ref, then `run`, `assemble`, `next build`, `wrangler deploy`; hash check; auto-rollback | job rows (S2 integration) | `safetycase/worker/`, `deploy/` |
| web | Static site: home, argument (GSN and CAE, rendering per stage 06), claim, methodology, confidence, sources; owner pages (R2) | built pages (S3) | `web/` |

## AC homes
| ACs | Home | Checked by |
|---|---|---|
| AC-1–5, 7–11, 21–27, 44 | case | pytest (S1), fast gate |
| AC-6 | case | full gate: `gsn2x` check of the shipped case (format per research/09) |
| AC-12, 19, 20 | inputs, snapshot | pytest (S1); AC-20 is a repo scan |
| AC-13 | web | test scanning `web/copy/*.ts` |
| AC-14–18 | model | pytest `slow`, box only (recovery test for AC-15; same-host rerun for AC-16) |
| AC-28–35, 42 | web | Playwright on the preview build, chromium + webkit + firefox, with axe |
| AC-40, 41, 43, 45 | web + api + worker | Playwright owner flow on preview: API with the test JWKS, a helper that mints owner tokens, `SAFETY_DEPLOY_CMD` stub instead of wrangler |
| AC-36–39, 41 | api, worker | pytest + FastAPI test client with locally minted ES256 keys and a test JWKS; stub deploy |
| AC-46 | web build | full gate: gitleaks on `web/out` |
| AC-47 | walkthrough | pytest (S1) |
| V-1–V-3 | stage 11 | holdout judges and operator mock interview, in VERIFY.md |
| Non-functional | gate | Lighthouse CI (mobile preset, median of 3 per public page: lab LCP, TBT, CLS), axe, no Set-Cookie; security review at stages 09 and 11 |

## Data model and migrations
- `case.yaml`: gsn2x-compatible elements. Defeater and CAE encoding follows research/09 (challenge T5). Our own fields use the `x-` prefix (ADR 0014): `x-cae-block`, `x-odd`, `x-rate-ratio: {city, outcome}`. In the documents, goal means claim and solution means evidence (CONTEXT.md).
- `inputs.yaml`: per city: rider-only miles `M`; per city × outcome: fleet count `k` and benchmark rate `b`. Each value is `{value, source: {cite, locator, url}}`. Also the ODD dimension lists, each with a source, and the default parameters. The spread set lives in the parameters, not the inputs.
- `data/sgo-fixture.csv`: committed subset of the NHTSA SGO ADS CSV; the URL and download date are recorded in `inputs.yaml`.
- `data/runs/<run_id>.json`: committed baseline results.
- SQLite. `runs(id PK, ref, commit_sha, params, results, statuses, state: running|done|failed, error, created_at, finished_at)`. `jobs(id PK, kind: run|publish|rollback, run_id, state, log_tail, created_at, finished_at)`. `publications(run_id, release_tag, published_at, snapshot_sha256)`. Each published snapshot file is kept as `snapshots/<run_id>.json`. Migrations are additive only. The worker copies the database file aside before migrating; restoring that copy loses newer runs, which can be reproduced from their parameters.

## Run identity (ADR 0015)
`run_id` = first 12 hex digits of sha256(canonical JSON of the parameters including the seed [sorted keys, no whitespace] + commit SHA of the ref). The commit SHA pins the code, case and inputs together. Repeating a done run returns it (200). Repeating a failed run replaces it. Only runs whose ref is the latest release tag can be published. Publishing reuses the stored results and never re-runs. The seed range is [0, 2^31−1].

## API contracts
Base `https://safety-api.papyrus-ai.net/v1`. Errors are `{error: {code, message, fields?}}`. Every route except `/healthz` requires the owner JWT. CORS allows the site origin only, plus localhost in dev.
- `POST /runs` with `{ref: "release"|"main", threshold, spreads[], mu_sd, tau_scale, seed}` returns 202 `{run_id, job_id}`, 200 for an existing done run, 409 when a run is already in progress, or 422 (AC-38).
- `GET /runs` returns the newest 100. `GET /runs/{id}` returns the run plus a comparison with the published run (AC-39, AC-40).
- `POST /runs/{id}/publish` returns 202 `{job_id}`, or 409 when the run is not on the latest release tag (AC-41).
- `GET /jobs/{id}` returns `{state, log_tail}`.
- `GET /draft` returns the diff from main to the latest release tag (AC-44).
- `GET /healthz` is public and returns `{ok, version}`.

## Authorization matrix
The matrix is in CONTEXT.md ("Access"). Owner means `sub == OWNER_SUB` (ADR 0012).

| Role | Resource | Allowed | Test |
|---|---|---|---|
| Anyone | `/healthz`, public pages | read | AC-34, `test_healthz_public` |
| Guest | other `/v1/*` | 401 | AC-36 |
| Signed-in non-owner | other `/v1/*` | 403 | AC-37 |
| Owner | runs, jobs, publish, draft | allow | AC-38–41, AC-45 |

## Threat model (STRIDE-lite)
ASVS L2 for the API and auth, L1 for the public site.

| Asset or boundary | Threat | Mitigation | Test or acceptance |
|---|---|---|---|
| Owner JWT | Spoofing | ES256 signature against the JWKS; `iss`, `aud`, `exp`; reject other algs (verification details pending research/08) | AC-36 (none, expired, bad signature, wrong iss/aud, HS256/none alg) |
| Owner role | Elevation | `sub == OWNER_SUB` on every route | AC-37 |
| Run parameters | DoS | Range validation; one run at a time (409); hard timeout 180 s kills the subprocess; restart marks orphans `failed: interrupted` | AC-38, `test_busy_returns_409`, `test_orphan_marked_failed` |
| Publish | Site tampering | Owner only; release-tag runs only; snapshot schema-validated before deploy; post-deploy hash check, auto-rollback on mismatch | AC-41, `test_publish_rejects_invalid_snapshot`, `test_publish_requires_release_run` |
| Cloudflare token | Disclosure | Only in the worker container, file mode 600, child-process environment only; the API container has none | `test_logs_contain_no_token`; compose review at the deploy ticket |
| Worker builds | Untrusted code | Builds only `git archive` exports of a fetched ref from `origin` into a temp directory; pinned Node and wrangler | `test_worker_exports_ref` |
| Owner token in browser | XSS theft | CSP and token storage per research/10; no `dangerouslySetInnerHTML` (lint) | e2e `csp_header_present`; lint |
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

## Non-functional budgets
Lab, Lighthouse mobile preset, median of 3 runs: LCP ≤ 2.0 s, TBT ≤ 200 ms, CLS ≤ 0.1. Field p75 is read after launch, not gated. Model run ≤ 120 s on the box (integration test). WCAG 2.2 AA: axe, plus a manual keyboard pass at stage 11. Guest pages set no cookies.

## Environments, deploy and rollback
- **dev:** Mac; `check`, `assemble`, fast pytest, `next dev`. No model runs.
- **CI:** GitHub Actions (public repo) runs the full gate except `slow`: ruff, pytest, tsc, eslint, gitleaks, osv-scanner, `assemble`, `next build`, Playwright with axe, Lighthouse. If Actions is refused, the box runs it.
- **box:** `slow` model tests, preview, production API and worker.
- **production:** Workers static assets, Worker `safety-argument`, custom domain `safety-argument.papyrus-ai.net`, deployed by the worker or `safetycase site publish <run>`. The API and worker run as compose services `safety_api` and `safety_worker` behind tunnel `safety`, with CNAME `safety-api` (operator approves). Librarian's `sme_*` is never touched.
- **Rollback:** `wrangler rollback` for the site, also run automatically on a hash mismatch. Earlier snapshots are kept in `snapshots/` for republishing. For the API, the previous image tag.

## Observability
JSON logs: route, status, run_id, sub UUID; never tokens. Jobs keep `log_tail` and `error`. Health: `/v1/healthz`. Synthetic check after each publish: the live `snapshot.json` sha256 must equal the recorded one, else auto-rollback.

## Walking skeleton (ticket 0)
uv package `safetycase` with `check` and `assemble` on a 3-node toy case and a toy results file, emitting `snapshot.json`. A Next.js static page lists its claims. `scripts/gate.sh fast` runs ruff, pytest (not `slow`), tsc and eslint. `scripts/gate.sh full` adds gitleaks, osv-scanner, `next build`, Playwright with axe and Lighthouse. `scripts/gate.sh slow` runs the model tests on the box. The Actions workflow runs `full`.

## Risks
| Risk | Likelihood | Impact | Response |
|---|---|---|---|
| Data cells missing per city × outcome | medium | scope of 9 claims | research/06; shrink to the existing cells via an ADR |
| gsn2x rejects our keys or lacks dialectic | medium | AC-6 | research/09; strip-export fallback |
| PyMC determinism | medium | AC-16 | same-host, cores=1 (research/11) |
| Papyrus OAuth path unsupported or slow | medium | R2 | research/08; R1 ships independently |
| UL 4600 wording from the 2019 draft | high | interview risk | operator checks the free digital view (operator gate) |
