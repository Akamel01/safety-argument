# Plan: AV safety case (structured safety argument)

Spec: [spec.md](spec.md) · ADRs: [0001–0014](../../adr/) · Map: n/a (way is clear from the grilling; no wayfinder map needed)

## Destination
Public viewer of an illustrative GSN/CAE AV safety case live at safety-argument.papyrus-ai.net. Guests can read everything; the owner's control panel sits behind the Papyrus account. The collision-rate branch is backed by a reproducible hierarchical Bayesian run on public data. All gates are green and all journeys pass.

## Architecture sketch
Prior art: road-digital-twin (twin.papyrus-ai.net) uses a static Next.js export on Workers static assets, plus FastAPI on the box behind its own Cloudflare tunnel, with a publish job that rebuilds and deploys the site. This plan copies that pattern (ADR 0010).

```mermaid
flowchart LR
  G[Guest browser] -->|static only| W[Workers static assets\nsafety-argument.papyrus-ai.net\nsnapshot.json + pages]
  O[Owner browser] --> W
  O -->|OAuth 2.1 + PKCE| P[papyrus-ai.net sign-in\nSupabase Auth]
  O -->|Bearer JWT| A[FastAPI on box\nsafety-api.papyrus-ai.net\nown tunnel 'safety']
  A --> D[(SQLite runs)]
  A -->|publish job: build snapshot, next build, wrangler deploy| W
  R[git: case.yaml, inputs.yaml, sgo fixture] --> B[safetycase build]
  B --> W
```

## Modules and interfaces
| Module | Responsibility | Interface (seam) | Owner area (paths) |
|---|---|---|---|
| case | Load YAML, validate it against the JSON Schema, check GSN v3 link rules, orphans, cycles and roots, compute claim status (ADR 0009), the ledger, m\|n and coverage, and diff two cases | `safetycase check`, `safetycase build` → snapshot (S1) | `safetycase/case/`, `schema/` |
| inputs | Load the sourced inputs and keep their citations; extract and de-duplicate the SGO fixture; compute VRU shares | called by build; outputs sit in the snapshot (S1) | `safetycase/inputs/`, `data/` |
| model | The hierarchical model of ADR 0005 in PyMC: posteriors, the sensitivity set, miles needed. This is the only statistics code; the operator reviews it line by line | `run(params, inputs, seed) -> results` via build (S1) | `safetycase/model/` |
| snapshot | Assemble one JSON (case, statuses, results, ledger, coverage, sources, run id); the schema forbids aggregates on non-leaf claims | the snapshot JSON Schema is the contract for web and API | `safetycase/snapshot.py`, `schema/snapshot.schema.json` |
| walkthrough | Render `docs/walkthrough.md` from a template with snapshot references, and check that it covers every developed id (AC-47) | build step (S1) | `docs/walkthrough.tmpl.md` |
| api | Owner-only endpoints for runs and publishing; verify JWTs; store runs; run publish jobs | HTTP (S2) | `safetycase/api/` |
| web | Static Next.js site: home, argument (GSN and CAE views), claim detail, methodology, confidence, sources; owner pages (panel, run, draft) | built pages (S3) | `web/` |
| deploy | Compose service for the API, tunnel config, wrangler config, publish and rollback | runbook plus `safetycase site publish\|rollback` | `deploy/`, `web/wrangler.jsonc` |

## AC homes
| ACs | Home | Where it is checked |
|---|---|---|
| AC-1–5, 7–11, 21–27, 44 | case | pytest (S1), fast gate |
| AC-6 | case | full gate step `gsn2x check` on the shipped case |
| AC-12, 19, 20 | inputs, snapshot | pytest (S1); AC-20 is a repo scan test |
| AC-13 | web | test scanning `web/copy/*.ts` for digits outside the allowlist |
| AC-14–18 | model | pytest marked `slow`, full gate on the box (parameter recovery for AC-15; same-host byte-identical rerun for AC-16) |
| AC-28–35, 42 | web | Playwright (S3) on the preview build, chromium + webkit + firefox, with axe |
| AC-40, 41, 43, 45 | web + api | Playwright owner flow on preview: the API runs with the stand-in JWKS; a test helper mints an owner token and injects it as the signed-in session; `NEXT_PUBLIC_PAPYRUS_AUTH_URL` points at the papyrus-home stand-in for the AC-43 redirect; `SAFETY_DEPLOY_CMD` points at a stub that copies `web/out` to the preview server instead of `wrangler deploy` |
| AC-36–39, 41 | api | pytest + FastAPI test client (S2), with locally minted ES256 keys as a stand-in JWKS and the stub deploy command |
| AC-46 | web build | full gate: gitleaks on `web/out` |
| AC-47 | walkthrough | pytest (S1) |
| V-1–V-3 | stage 11 | holdout judges (V-1, V-2) and an operator mock interview (V-3), recorded in VERIFY.md |
| Non-functional | gate | full gate: Lighthouse CI, mobile preset, median of 3 runs per public page, asserting lab LCP, TBT and CLS (G44), axe in Playwright (U8), no Set-Cookie check (G07); security review at stage 09 (G28) and verify (G43) |

## Data model and migrations
- `case.yaml`: GSN elements `{id, type: goal|strategy|solution|context|assumption|justification, text, undeveloped?, supportedBy[], inContextOf[], cae_block? (strategies), defeaters[]}`. gsn2x key names (ADR 0003); our extra keys go under `x-` so gsn2x ignores them (checked at ticket 1, research/01 open item).
- `defeater`: `{id, type: rebutting|undermining|undercutting, target, status: eliminated|open|residual, reason, evidence?[]}`.
- `inputs.yaml`: per city and outcome: fleet count k, rider-only miles m, benchmark rate, each value `{value, source: {cite, locator, url}}`; plus the ODD dimension cells and the default parameters.
- `data/sgo-fixture.csv`: a committed subset of the public NHTSA SGO ADS CSV (only the fields we use), with the download date and URL recorded in `inputs.yaml`.
- Runs are idempotent: `run_id` is the content hash (spec), so a repeated request with the same parameters, inputs and git SHA returns the existing run (200) instead of inserting a new row.
- SQLite `runs(id TEXT PK, params JSON, results JSON, statuses JSON, git_sha, created_at, finished_at, state: queued|running|done|failed, error)`; `publications(run_id, release_tag, published_at, snapshot_sha256)`; every published snapshot file is also kept as `snapshots/<run_id>-<tag>.json`, so a rollback redeploys the stored file and never recomputes. One initial migration. Later changes are additive (expand, then migrate, then contract). Before any migration the API copies the database file aside, which is the down step. Restoring that copy loses runs made after the migration (accepted: runs are reproducible from their parameters).

## API contracts
Base `https://safety-api.papyrus-ai.net/v1`. JSON errors `{error: {code, message, fields?}}`. Every route except `/healthz` requires the owner's Bearer JWT. CORS allows only `https://safety-argument.papyrus-ai.net` (and localhost in dev).
- `POST /runs` with `{threshold, spreads[], mu_sd, tau_scale, seed}` → 202 `{run_id}` | 200 existing run (idempotent) | 422 (AC-38) | 429 when the queue (3) is full
- `GET /runs` → the list, newest first, 50 per page, `?cursor=` · `GET /runs/{id}` → the run with its comparison to the published run (AC-39, AC-40)
- `POST /runs/{id}/publish` → 202 `{job_id}`; the job builds the snapshot, runs `next build` and `wrangler deploy`, then records the publication (AC-41)
- `GET /draft` → the diff between main and the last release tag (AC-44)
- `GET /healthz` (public, no data) → `{ok, version}`
Versioning: path prefix `/v1`; breaking changes get `/v2`.

## Authorization matrix
The matrix lives in CONTEXT.md under "Access"; this table maps each cell to the test that covers it. Owner = the JWT `sub` equals `OWNER_SUB` (environment variable on the box).

| Role | Resource | Allowed | Test id |
|---|---|---|---|
| Guest | public pages, snapshot | read | AC-34, e2e guest-no-api |
| Guest | any `/v1/*` except healthz | deny 401 | AC-36 |
| Signed-in non-owner | any `/v1/*` | deny 403 | AC-37 |
| Owner | runs: create, read | allow | AC-38, AC-39 |
| Owner | publish | allow | AC-41 |
| Owner | draft | read | AC-45 |

## Threat model (STRIDE-lite)
ASVS level: L2 for the API and auth; L1 for the public site.

| Asset or boundary | Threat | Mitigation | Test id or accepted by |
|---|---|---|---|
| Owner JWT | Spoofing: a forged or expired token | Verify ES256 signature against the Papyrus Supabase JWKS, plus `iss`, `aud`, `exp`; never decode without verifying | AC-36 (expired, bad signature, none) |
| Owner role | Elevation: another Papyrus user | `sub == OWNER_SUB` checked on every route | AC-37 |
| Run parameters | Tampering or DoS: extreme values, long runs | Range validation (AC-38); one run at a time; 180 s hard timeout (target 120 s); queue length 3, then 429 | AC-38; api test `test_queue_full_returns_429` |
| Publish | Tampering with the public site | Only the owner may publish; the snapshot is schema-validated before deploy; its hash is recorded | AC-41; api test `test_publish_rejects_invalid_snapshot` |
| Cloudflare token on box | Information disclosure | Token file mode 600 outside the repo; passed only in the child process environment; never logged | api test `test_logs_contain_no_token` (captures logs during an authenticated request and a publish) |
| Redirect after sign-in | Open redirect | `next` restricted to this site's origin | AC-43 |
| Client bundle | Leaked secret | Only public values in `NEXT_PUBLIC_*`; gitleaks on `out/` | AC-46 |
| Box | DoS against Librarian production | Guests never reach the box; the API container has CPU and memory limits | AC-34; compose `cpus`/`mem_limit` checked by the orchestrator at the deploy ticket's review |
| Owner token in the browser | Theft via XSS | Strict CSP (no inline script, `connect-src` limited to the site, papyrus-ai.net auth and the API); token kept in memory, not localStorage; React escaping only, no `dangerouslySetInnerHTML` | e2e `csp_header_present`; lint rule bans `dangerouslySetInnerHTML` |
| Publish job | Running untrusted code on the box | The job builds only from the box's clone of `origin` at a release tag (no working-tree edits), pinned Node and wrangler versions | api test `test_publish_checks_out_tag`; reviewed at the deploy ticket |
| API | Brute force or noise on 401 | Cloudflare rate-limiting rule on `safety-api` (operator approves) plus a per-IP limit in the API (20 per minute) | api test `test_rate_limit_429` |
| Logs | Repudiation | Each run and publish logs the owner `sub`, the run id and the git SHA | api test `test_audit_line_per_run_and_publish` |

## Personal-data inventory
| Field | Purpose | Retention | Deletion path | Logged? (must be no) |
|---|---|---|---|---|
| owner `sub` (UUID) | authorization, audit | life of the project | delete `runs.db` | only the UUID, no email |
| access token | per request only | not stored | n/a | no |

## Non-functional budgets
LCP ≤ 2.0 s p75 on mobile, INP ≤ 200 ms, CLS ≤ 0.1 (Lighthouse in the full gate); model run ≤ 120 s on the box (integration test); WCAG 2.2 AA (axe in e2e plus a manual keyboard pass); guest pages set no cookies (e2e).

## Environments, deploy and rollback
Environments: dev (Mac: build and pytest only); preview (production build served on the box over Tailscale; Playwright runs there); production.
Deploy path: the web is a static export on Workers static assets, Worker `safety-argument`, custom domain `safety-argument.papyrus-ai.net`, deployed by the publish job or by hand with `safetycase site publish <run>`. The API runs as a compose service `safety_api` on the box behind tunnel `safety` with one CNAME `safety-api` (the operator approves the DNS record). Librarian's `sme_*` services and tunnel are never touched.
Rollback: `safetycase site rollback` republishes the previous publication (under 5 min). For the API, redeploy the previous image tag, and restore `runs.db` from the copy made before migration.
Flags: none needed; the owner pages are inert without the API.

## Observability
Logs: JSON lines from the API (route, status, run_id, sub UUID; never tokens). Errors: none hosted; failed runs keep their `error` field, and the publish job writes its outcome to history. Health: `/v1/healthz`. Synthetic check: after each publish, fetch the live `snapshot.json` and compare its sha256 with the recorded one.

## Repo on the box
The API container mounts a read-only clone of `origin` (`/data/safety-argument/repo`). The publish and draft jobs run `git fetch --tags` and read the release tag and main from it. Its working tree is never edited by hand.

## Walking skeleton (ticket 0)
uv project `safetycase` with `safetycase build` on a 3-node toy case producing `snapshot.json`. A Next.js static page lists the snapshot's claims. `scripts/gate.sh`: fast mode runs ruff, pytest (excluding `slow`), `tsc --noEmit` and eslint. Full mode adds pytest `slow` (the model), gsn2x check, gitleaks (repo and `web/out`), osv-scanner, `next build`, Playwright with axe, and Lighthouse CI. The full gate runs only on the box (the Mac runs no model work). CI: GitHub Actions running `scripts/gate.sh fast` (free on public repos), else the fast gate on the box.

## Risks
| Risk | Likelihood | Impact | Response |
|---|---|---|---|
| gsn2x rejects our `x-` keys | medium | AC-6 fails | ticket 1 tests it first; fall back to exporting a stripped copy for gsn2x |
| PyMC determinism | medium | AC-16 flaky | AC-16 is same-host byte-identical (fixed seed, fixed chains, single process); model tests run only in the full gate on the box |
| Papyrus OAuth client not registered in time | medium | panel release blocked | cross-job papyrus-home ticket at stage 07; public site ships first (release 1) |
| SGO CSV schema changes | low | AC-19 | committed fixture with its download date |
| UL 4600 wording from the 2019 draft | high | an interview embarrassment | operator checks the free digital view before release (operator gate) |
