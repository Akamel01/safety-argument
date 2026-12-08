# Plan: AV safety case (structured safety argument)

Spec: [spec.md](spec.md) · ADRs: [0001–0010](../../adr/) · Map: n/a (way is clear from the grilling; no wayfinder map needed)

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

## Data model and migrations
- `case.yaml`: GSN elements `{id, type: goal|strategy|solution|context|assumption|justification, text, undeveloped?, supportedBy[], inContextOf[], cae_block? (strategies), defeaters[]}`. gsn2x key names (ADR 0003); our extra keys go under `x-` so gsn2x ignores them (checked at ticket 1, research/01 open item).
- `defeater`: `{id, type: rebutting|undermining|undercutting, target, status: eliminated|open|residual, reason, evidence?[]}`.
- `inputs.yaml`: per city and outcome: fleet count k, rider-only miles m, benchmark rate, each value `{value, source: {cite, locator, url}}`; plus the ODD dimension cells and the default parameters.
- `data/sgo-fixture.csv`: a committed subset of the public NHTSA SGO ADS CSV (only the fields we use), with the download date and URL recorded in `inputs.yaml`.
- SQLite `runs(id TEXT PK, params JSON, results JSON, statuses JSON, git_sha, created_at, finished_at, state: queued|running|done|failed, error)`; `publications(run_id, published_at, snapshot_sha256)`. One initial migration. Later changes are additive (expand, then migrate, then contract). Before any migration the API copies the database file aside, which is the down step.

## API contracts
Base `https://safety-api.papyrus-ai.net/v1`. JSON errors `{error: {code, message, fields?}}`. Every route requires the owner's Bearer JWT. CORS allows only `https://safety-argument.papyrus-ai.net` (and localhost in dev).
- `POST /runs` with `{threshold, spreads[], mu_sd, tau_scale, seed}` → 202 `{run_id}` | 422 (AC-38)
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
| Run parameters | Tampering or DoS: extreme values, long runs | Range validation (AC-38); one run at a time; 300 s timeout; queue length 3 | AC-38, test-run-queue-limit |
| Publish | Tampering with the public site | Only the owner may publish; the snapshot is schema-validated before deploy; its hash is recorded | AC-41, test-publish-validates |
| Cloudflare token on box | Information disclosure | Token file mode 600 outside the repo; passed only in the child process environment; never logged | test-no-token-in-logs |
| Redirect after sign-in | Open redirect | `next` restricted to this site's origin | AC-43 |
| Client bundle | Leaked secret | Only public values in `NEXT_PUBLIC_*`; gitleaks on `out/` | AC-46 |
| Box | DoS against Librarian production | Guests never reach the box; the API container has CPU and memory limits | AC-34; compose limits reviewed |
| Logs | Repudiation | Each run and publish logs the owner `sub`, the run id and the git SHA | test-audit-log |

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

## Walking skeleton (ticket 0)
uv project `safetycase` with `safetycase build` on a 3-node toy case producing `snapshot.json`. A Next.js static page lists the snapshot's claims. `scripts/gate.sh`: fast mode runs ruff, pytest, `tsc --noEmit` and eslint; full mode adds gitleaks, osv-scanner, `next build`, and Playwright on the box. CI: GitHub Actions running `scripts/gate.sh fast` (free on public repos); fall back to running the gate on the box.

## Risks
| Risk | Likelihood | Impact | Response |
|---|---|---|---|
| gsn2x rejects our `x-` keys | medium | AC-6 fails | ticket 1 tests it first; fall back to exporting a stripped copy for gsn2x |
| PyMC determinism across machines | medium | AC-16 flaky | fix the seed and chains, run tests on the box only, compare at a tolerance plus byte-identical on the same host |
| Papyrus OAuth client not registered in time | medium | panel release blocked | cross-job papyrus-home ticket at stage 07; public site ships first (release 1) |
| SGO CSV schema changes | low | AC-19 | committed fixture with its download date |
| UL 4600 wording from the 2019 draft | high | an interview embarrassment | operator checks the free digital view before release (operator gate) |
