# Contract: owner API `/v1` (R2)

Base `https://safety-api.papyrus-ai.net/v1`. Guests never call it (FR-034). Stack and rules: ADR 0008, 0012, 0015, 0017.

- **Auth**: every route except `/healthz` needs `Authorization: Bearer <JWT>`. ES256 only; `iss`, `aud`, `exp` and the `client_id` allowlist (only the registered safety-argument client; any other `client_id` returns 401) are checked against the Papyrus JWKS. The JWKS is cached for 10 minutes; if it cannot be fetched and no cached key verifies the token, the API fails closed with 503 `auth_unavailable` (FR-055). Owner means `sub == OWNER_SUB`.
- **Errors**: `{error: {code, message, fields?}}`, except every auth failure (401), which returns exactly `{"error":"unauthorized"}`. `exp` and `nbf` allow 60 s of clock leeway.
- **Requests**: POST bodies must be `application/json` (else 415) and at most 16 KB (else 413) (FR-060). A token missing `sub` or `exp` returns 401. Unknown body fields, a `ref` other than `release` or `main`, non-finite numbers, duplicate `spreads`, a `{run_id}` that is not 12 lowercase hex characters and a `{job_id}` that is not a UUID return 422 (FR-037); `spreads` are sorted ascending before the run id is hashed.
- **CORS**: the site origin only, plus localhost in dev.
- **Concurrency**: one run at a time; a busy API returns 409. No queue, no paging.

| Method and path | Auth | Request | Responses | Spec |
|---|---|---|---|---|
| `POST /runs` | owner | `{ref: "release"\|"main", threshold, spreads[], mu_sd, tau_scale, seed}` | 202 `{run_id, job_id}`; 200 `{run_id}` for an existing done run; 409 busy; 422 `fields` per bad value; 401; 403; 413; 415; 503 `auth_unavailable` | FR-037, FR-035, FR-036, FR-055, FR-060 |
| `GET /runs` | owner | none | 200 newest 100 runs | FR-038 |
| `GET /runs/{id}` | owner | none | 200 run plus comparison with the published run; 404; 422 for a malformed `{id}` | FR-038, FR-039 |
| `POST /runs/{id}/publish` | owner | none | 202 `{job_id}`; 409 when the run is not on the latest release tag; 422 for a malformed `{id}` | FR-040 |
| `GET /jobs/{id}` | owner | none | 200 `{state, log_tail}`; 404; 422 for a `{id}` that is not a UUID | FR-040 |
| `GET /draft` | owner | none | 200 the stored diff from main to the latest release tag (the worker computes it, it has the repo, and stores it as JSON; the API only reads it); 404 `no_release_tag` when no tag exists; 401; 403; 503 `auth_unavailable` | FR-042, FR-043, FR-056 |
| `GET /healthz` | public | none | 200 `{ok}` | n/a |

## Parameter ranges (422 outside these)
| Field | Default | Allowed |
|---|---|---|
| `threshold` | 0.95 | [0.80, 0.999] |
| `spreads` | {0, 0.2, 0.4} | 1 to 5 values, each in [0, 1.0] |
| `mu_sd` | 1 | [0.1, 5] |
| `tau_scale` | 0.5 | [0.05, 2] |
| `seed` | model-spec default | integer in [0, 2^31 - 1] |

## Behaviour notes
- The API writes job rows only and never starts subprocesses; the host worker does (challenge T3).
- A run with the same parameters and commit SHA as a done run returns 200 with the existing id. A failed run is replaced on retry.
- At start-up the worker marks rows still `running` as `failed: interrupted`. A hard timeout of 600 s kills the run (ADR 0024).
- Publish never re-runs the model. After deploy the worker compares the live `snapshot.json` sha256 with the recorded one; on mismatch it runs `wrangler rollback` to the previous version and marks the job `failed` (`rollback`) (FR-057). Deploy refuses a release tag whose commit has no passing full-gate result (FR-058). A run whose diagnostics fail after one retry ends `failed: diagnostics` and cannot be published (FR-059).
- `scripts/release.sh` (R1) and the worker publish (R2) refuse to deploy when no release tag exists (FR-056). In R1 the hash is recorded by deploying `/snapshot.sha256` beside the snapshot and appending a line to `deploy/releases.log` on the box; the `publications` table is R2 only.
- Every run, publish and rollback logs `sub`, run_id and commit SHA; tokens are never logged.
