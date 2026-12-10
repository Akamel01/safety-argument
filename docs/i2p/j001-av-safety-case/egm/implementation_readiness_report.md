# Goldfish Review Report

**Target:** `docs/i2p/j001-av-safety-case/plan.md` (full file, lines 1-129)
**Stage:** 9 (Implementation Readiness Test)
**Context given to reviewers:** spec.md, CONTEXT.md, ADRs 0001-0014, prior art in `road-digital-twin` and `papyrus-home/standin`.

## Reviewer Status

| Reviewer | Status | Verdict | Raw counts (before dedup) |
| --- | --- | --- | --- |
| `egm-implementation-readiness` | completed | FAIL | 8 Blocker, 18 Major, 7 Nit |
| `egm-codebase-details` | completed | FAIL | 4 Blocker, 16 Major, 6 Nit |
| `egm-style` | completed | Not ready | 0 Blocker, 11 Major, 17 Nit |

After deduplication: **9 Blockers, 25 Majors, 21 Nits.**

Note: `/Users/akamel/Documents/papyrus-home/standin/README.md` does not exist. Two reviewers used `papyrus-home/README.md` (lines 11, 20, 27-30) and `standin/server.mjs` instead.

## Summary

The plan works as an architecture summary. Its AC homes, threat model and authorization matrix are solid. It is not yet a build plan. An implementer working ticket by ticket would have to make decisions themselves in five areas:

1. **Ticket queue:** the plan gives no ticket queue and no file manifest.
2. **Contracts:** the snapshot, case.yaml, inputs.yaml, API bodies, model and build CLI contracts are undefined.
3. **Box mechanics:** the publish job contradicts its own mount and the prior art it claims to copy (read-only clone, toolchain, where the job runs).
4. **Auth:** the owner sign-in flow does not work against papyrus-home as it is today, and the "stand-in JWKS" it relies on does not exist.
5. **CSP:** the strict CSP breaks a Next.js static export.

Fixing the plan also means amending spec line 173 (auth tests against the stand-in) and reconciling ADR 0003 with ADR 0014 (how defeaters are encoded).

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. No ticket or phase breakdown, ordering or dependencies - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 3, 52, 92, 94, 119-120, 125, 127
* **Discrepancy Description**: Only "ticket 0" (the walking skeleton) is defined. "Ticket 1", "the deploy ticket" and "release 1" are mentioned but never scoped. No ticket has a scope, ACs, files, dependencies or an order. Nothing says which tickets make up release 1 (public site only) and which make up the panel release, or which tickets can run in parallel (for example, the web against a fixture snapshot). "Map: n/a" removes the only other place a dependency map could live.
* **Rationale & Recommendation**: Add an ordered ticket table with columns id, title, depends-on, ACs, exact files, and done-when (gate mode). Mark the release-1 subset. One possible order:
  1. Skeleton.
  2. Case schema plus the gsn2x `x-` probe.
  3. Well-formedness checks.
  4. Inputs and SGO.
  5. Model.
  6. Statuses, ledger and coverage.
  7. Snapshot schema and build.
  8. Diff.
  9. Walkthrough.
  10. Web public pages.
  11. API core and auth.
  12. Runs queue.
  13. Publish and rollback.
  14. Owner pages.
  15. Deploy, tunnel and runbook.

### B2. The snapshot JSON, called "the contract", has no defined shape - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness` (supported by `egm-style` N5)
* **Affected Scope:** Lines 29, 33, 52-57
* **Discrepancy Description**: The Python, web and API code all depend on the snapshot (ADR 0011). The plan lists only topics: "case, statuses, results, ledger, coverage, sources, run id". It leaves all of the following undefined:
  - top-level keys and a schema version field;
  - whether claims are an array or a map keyed by id;
  - the fields for each claim: status, `causes[]` (AC-17), miles needed and its "not attainable" variants (AC-18);
  - the result fields for each spread (median, CI bounds, P(RR<1), P(RR>1));
  - the `branches` section (m, n, open and residual ids, coverage or "n/a", warning);
  - how argument coverage is represented;
  - the shape of the ODD matrix;
  - how values reference the sources registry;
  - the headline counts;
  - the release tag, run id and git SHA.

  JSON Schema cannot work out whether a claim is a leaf. So "forbid aggregates on non-leaf claims" (AC-23) needs an explicit `kind` discriminator with an if/then rule. The plan also does not give the output path, or say whether the web imports the snapshot at build time or fetches it at runtime. That choice affects AC-34, AC-42 and Lighthouse.
* **Rationale & Recommendation**: Put the content of `schema/snapshot.schema.json` in the plan, or at least a fully keyed example snapshot. Include the leaf discriminator rule, the output path (for example `web/public/snapshot.json`) and the load mode (build-time import vs runtime fetch).

### B3. The box clone is "read-only", but jobs run git fetch and build from it - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 63, 64, 94, 117
* **Discrepancy Description**: Line 117 mounts a read-only clone, and in the same breath the jobs run `git fetch --tags` in it, which writes to `.git`. The publish job also runs `next build`, which writes `web/node_modules`, `web/.next` and `web/out`. In the prior art this build runs in a writable checkout (`road-digital-twin/twin/site.py:161-163`). Line 94 says "no working-tree edits", yet a test is named `test_publish_checks_out_tag`. The plan never says where the tag is checked out, where `npm ci` runs, or whether the container has network access to npm and GitHub.
* **Rationale & Recommendation**: Specify:
  - A writable mirror owned by the container uid (for example `/data/safety-argument/repo.git`). Keep "read-only" only in the sense of "never edited by hand".
  - The publish procedure, step by step:
    1. `git fetch --tags`.
    2. `git worktree add --detach /tmp/pub-<job> <tag>` (or `git archive`).
    3. `safetycase build --results <run>`.
    4. `npm ci && next build`.
    5. `$SAFETY_DEPLOY_CMD`.
    6. Record the publication.
    7. Remove the worktree.

### B4. Running publish inside the API container contradicts the prior art the plan "copies" - Severity: Blocker
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Lines 9, 18, 31, 63, 89, 94, 109
* **Discrepancy Description**: The plan builds and deploys from inside the API container. The prior art does not work that way:
  - The twin API does no subprocess calls at all (`twin/api.py:3-5`).
  - Twin publishes run in a host worker (`docs/runbooks/box-job-queue.md:28-33`, `jobqueue.py:185-192`).
  - That host worker uses Node from `~/.local/node` (`site-auto-publish.md:34-36`, `site.py:119-125`).
  - The twin image is `python:3.11-slim`, with no Node, npm, git or wrangler (`Dockerfile:4-27`).
  - The Cloudflare token file is mode 600 and owned by the host user (`site.py:25-27, 102-116`), so a non-root container user (uid 10001 pattern) cannot read it.
* **Rationale & Recommendation**: Choose one of two options:
  - **Copy the twin shape.** The API only enqueues jobs, and a host worker builds and deploys.
  - **Keep the build in the container.** Then state its toolchain: the Node version, the wrangler pin (the twin uses `wrangler@4.151.2`, `site.py:23`), the token mount path and owner uid, a token-file env var (like `TWIN_CF_TOKEN_FILE`), and `CLOUDFLARE_ACCOUNT_ID`.

  Either way, correct the "copies that pattern" claim on line 9.

### B5. Run identity, build modes and "where the model runs" are ambiguous and contradictory - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 19-20, 28, 56, 63, 108, 120
* **Discrepancy Description**: Five problems:
  - (a) The model runs "via build", so `safetycase build` samples PyMC. Yet line 108 has the Mac doing "build and pytest", and line 120 says "the Mac runs no model work". Ticket 0 also runs build on the Mac.
  - (b) Inside the container it is undefined which git SHA goes into `run_id`: the image's baked commit (images usually have no `.git`), the clone's HEAD, or the latest release tag. It is also undefined which `inputs.yaml` is used and hashed.
  - (c) Publish combines "latest release tag plus that run". If the run used main's inputs and the tag's inputs differ, the published numbers and the sources will not match.
  - (d) Runs store `statuses`, which depend on the case's defeaters. The plan does not say which case version they were computed against, or whether they are recomputed at publish. This matters because AC-40 compares statuses.
  - (e) The build CLI has no defined signature or exit codes.
* **Rationale & Recommendation**: Define the build CLI, for example `safetycase build --case <p> --inputs <p> [--results <run.json> | --run-model --params <json>] --out <p>`, with its exit codes. Then pin four rules:
  - The image carries the SHA through a `GIT_SHA` build arg.
  - API runs read the case and inputs at the latest release tag.
  - Statuses are recomputed at publish against the tag's case.
  - Publish refuses when the run's inputs hash differs from the tag's.

  Say what the Mac runs (for example, build with `--results` from a cached fixture).

### B6. The model specification is too thin to implement deterministically - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 28, 42, 126; ADR 0005
* **Discrepancy Description**: The plan leaves these decisions open:
  - one hierarchy (μ, τ) per outcome over the 3 cities, or one shared across all 9 claims;
  - centered or non-centered parameterization (non-centered is essential with 2 serious-injury events);
  - the exact likelihood, for example k ~ Poisson(RR·b_true·m) with b_true ~ LogNormal(ln b, σ), and the units of b;
  - how spread = 0 is handled (σ = 0 makes the LogNormal invalid);
  - whether there is one fit per spread (up to 5 fits within the 120 s budget);
  - sampler settings: draws, tune, chains, target_accept, cores, how the seed is derived per spread;
  - PyMC and PyTensor version pins, and BLAS thread pinning;
  - output rounding and canonical serialization for "byte-identical" (AC-16);
  - the structure returned by `run()`;
  - the fixed true-RR set and the synthetic-data procedure for AC-15.
* **Rationale & Recommendation**: Add a Model section with a PyMC model outline, all of the settings above, the AC-15 true-RR table, and the fixed-benchmark branch for spread = 0.

### B7. The owner sign-in flow is unspecified and does not work with papyrus-home as built - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 15-16, 44, 90, 93; spec AC-43
* **Discrepancy Description**: The flow has gaps on both ends, plus an untestable session:
  - **papyrus-home side.** Its `/sign-in?next=` signs the user in with supabase-js and stores the session on the papyrus-ai.net origin (`app/(site)/sign-in/page.tsx`, `lib/returnTo.ts:27-33`). No token reaches safety-argument.papyrus-ai.net. A real OAuth 2.1 flow starts at Supabase `/auth/v1/oauth/authorize?client_id&redirect_uri&code_challenge&state`, not at `/sign-in?next=`.
  - **This site's side.** The plan names none of these: authorize URL, token URL, client_id, scopes, redirect_uri, callback route, where the PKCE verifier and state are kept, how AC-43's `next` maps onto OAuth `state`, or what happens when the 1 h token expires (stand-in `exp: now+3600`, `server.mjs:20`).
  - **Token storage.** A memory-only token is lost on every full page load.
  - **Tests.** The stand-in has no `/oauth/authorize`, `/oauth/token` or `/sign-in` routes (`server.mjs:140-158`), so pointing AC-43 at it proves nothing. A memory-only token cannot be planted by Playwright storage APIs, so the "test helper injects the session" step (line 44) needs an in-app hook. If that hook ships to production, it is an auth bypass.
* **Rationale & Recommendation**: Write the flow step by step:
  - the env vars (for example `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_PAPYRUS_CLIENT_ID`);
  - a static callback route (for example `/auth/callback/`);
  - the verifier and state held in sessionStorage;
  - the token exchange request and response;
  - expiry and reload behaviour (accepted re-auth, or a refresh token);
  - `next` carried in `state`, with same-origin validation.

  For tests, either:
  - drive the real PKCE flow against a fake authorize/token endpoint intercepted with Playwright `context.route` (as `papyrus-home/e2e/run.mjs:36-42` does), or
  - use a build-time-only hook (for example `NEXT_PUBLIC_E2E=1`), with a gate that proves the hook is absent from the production bundle.

  Add the client id to `papyrus-home/data/firstParty.ts` as part of the cross-job ticket, so the owner skips the consent screen.

### B8. The "stand-in JWKS" does not exist, and stand-in tokens are unsigned - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness` (Blocker), `egm-codebase-details` (Major), `egm-style` (Nit)
* **Affected Scope:** Lines 44, 45; spec line 173; ADR 0012
* **Discrepancy Description**: `papyrus-home/standin/server.mjs` serves no JWKS. Its tokens are `header.payload.standin` (line 22), with a literal fake signature, no `kid` and no `iss`. Every one of them fails the ES256 verification the plan requires. Line 44's "API runs with the stand-in JWKS" therefore refers to nothing. Spec line 173 ("auth tests run against the papyrus-home local stand-in") also conflicts with line 45 ("locally minted ES256 keys").
* **Rationale & Recommendation**: Specify a JWKS test fixture in this repo (for example `tests/helpers/jwks.py`) that:
  - generates an ES256 key;
  - serves `/.well-known/jwks.json` on a fixed port, or is injected for pytest;
  - mints tokens with `kid`, `iss`, `aud`, `sub` and `exp`.

  Say how the preview API starts with this fixture and a test `OWNER_SUB`. Use the papyrus-home stand-in only as the AC-43 redirect target, if at all. Amend spec line 173. Use the names "test JWKS fixture" and "papyrus-home sign-in stand-in" consistently.

### B9. A strict "no inline script" CSP breaks a Next.js static export, and no header mechanism is defined - Severity: Blocker
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Line 93
* **Discrepancy Description**: The twin site uses the App Router with `output: "export"` (`web/next.config.mjs:3`). App Router pages embed inline `<script>` tags (the `self.__next_f.push(...)` flight payload and the bootstrap). Nonces need per-request rendering, which a static export does not have. So `script-src 'self'` blocks hydration. Workers static assets with no Worker script (`wrangler.jsonc:1-7`) can set headers only through a `_headers` file in the assets directory. Neither the plan nor the twin has one. The Tailscale preview server must serve the same headers, or `csp_header_present` cannot pass there.
* **Rationale & Recommendation**: Choose one strategy:
  - (a) A post-build step hashes every inline script in `web/out/**/*.html` and writes `web/out/_headers` with `'sha256-…'` sources.
  - (b) Accept `'unsafe-inline'` for scripts as a recorded risk.
  - (c) Use the Pages Router.

  Give the exact CSP string, the file path, and how the preview server applies the headers.

---

### M1. No exact file manifest (write allowlist) - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 23-33 (directories only)
* **Discrepancy Description**: The plan names directories, not files. Missing paths include:
  - `case.yaml` and `inputs.yaml` (location never stated);
  - `schema/case.schema.json`, `pyproject.toml`, `uv.lock`;
  - the snapshot output path;
  - `docs/walkthrough.md` (generated or committed?);
  - the `web/copy/*.ts` files, `web/package.json`, `web/next.config.mjs`, `web/public/_headers`;
  - Playwright, Lighthouse and eslint configs;
  - `scripts/gate.sh` and `.github/workflows/*.yml`;
  - `Dockerfile`, `deploy/compose.yaml`, the tunnel `config.yml`, `deploy/*.env.example`;
  - the runbook paths, the migration file, and the test fixture layout (malformed-case fixtures, diff fixture pairs).
* **Rationale & Recommendation**: Add a manifest of files to create or modify for each ticket (together with B1).

### M2. The case.yaml keys contradict the `x-` rule and misstate the gsn2x format - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 39, 52, 120; ADR 0003 vs ADR 0014
* **Discrepancy Description**:
  - Line 52 lists `cae_block?` and `defeaters[]` without the `x-` prefix, then says extra keys go under `x-`.
  - gsn2x reads a top-level map keyed by element id. It takes the element type from the id prefix (G/S/Sn/C/A/J), or from a `nodeType`/`node_type` override, not from a `type:` key. Its check flag is `gsn2x -c`, not a `check` subcommand. The current version is v4.3.1 (`research/01-gsn-cae-tools.md:97-109`).
  - ADR 0003 encodes defeaters with the GSN v3 dialectic extension, while ADR 0014 uses `x-` keys.
  - Several keys are missing: the rate-ratio binding (city, outcome), the SPI marker, the AC-10 "pending: road-digital-twin" note, how evidence names ODD cells (AC-25), the id convention, and how the four branch claims are identified for `branches`.
  - Defeater `evidence?[]` is undefined (element ids? do they count for AC-4 orphan detection?).
* **Rationale & Recommendation**: Give the exact YAML shape with an example for each element type, for example `x-cae-block`, `x-defeaters`, `x-rate-ratio: {city, outcome}`. Mark which keys are native gsn2x keys and which are ours. Pin the gsn2x version and say how it is installed. Use `gsn2x -c`. Reconcile ADR 0003 with ADR 0014.

### M3. Defeater targeting and status propagation are ambiguous - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Line 53; spec line 36; ADR 0009
* **Discrepancy Description**: In "an open defeater targeting the claim, its strategy, or evidence supporting it", two phrases are ambiguous. "Its strategy" could mean the strategy above the claim or the one below it. "Evidence supporting it" could mean direct or transitive support. It is also unclear whether `target` is one id or a list. Example: an open benchmark defeater on the in-service strategy. Does it cap only the in-service claim, or all nine rate-ratio claims?
* **Rationale & Recommendation**: State the resolution rule precisely and add a fixture for it.

### M4. inputs.yaml shape is unspecified, and "fleet count k" is misleading - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-style`
* **Affected Scope:** Lines 26, 54-55
* **Discrepancy Description**:
  - There is no YAML example, no city or outcome enum, and no benchmark units.
  - Line 54 lists miles "per city and outcome", but exposure is per city.
  - "Fleet count" reads as fleet size, but in ADR 0013 k is the crash count. The letter m also means two things: miles here, eliminated defeaters in m|n.
  - Fields are missing for the human VRU share and counts (AC-12, AC-19), the ODD cell structure, the default-parameter key names, and the SGO download date and URL.
  - The role of the Waymo hub totals (ADR 0006) is not stated.
  - There is no rule for where the numeric values come from (Kusano 2025, Scanlon 2024 Table 2). A coding model may invent them.
* **Rationale & Recommendation**: Provide a full YAML skeleton. Write "crash count k (per city × outcome); rider-only miles m (per city)". Either supply the values with locators or state the rule "operator supplies values; stubs fail until filled".

### M5. SGO extraction and de-duplication rules are undefined - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 27, 55; spec AC-19
* **Discrepancy Description**: The ADS data comes as separate CSVs: an archive for 2021 to June 2025, and the third-amendment regime from June 2025, with different reporting thresholds. Duplicates come from both report revisions and multiple entities (`research/05`, lines 58-60). The plan does not give:
  - the kept columns;
  - the filter (entity, date window matching exposure);
  - the de-duplication rule (latest Report Version per Report ID, then Same Incident ID);
  - the Phoenix/Maricopa city mapping;
  - the VRU mapping from "Crash With" values;
  - the share denominator;
  - whether a CLI regenerates the fixture.
* **Rationale & Recommendation**: Specify each rule, put the city mapping in `inputs.yaml`, and add a fixture test for each.

### M6. API request/response bodies and edge behaviours are missing - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 56, 60-66
* **Discrepancy Description**: Missing items:
  - response schemas for every route;
  - the body of the 200 idempotent hit;
  - the pagination envelope and cursor format;
  - the comparison shape in `GET /runs/{id}`, and its behaviour when nothing is published yet;
  - 404 for unknown ids;
  - the 422 `fields` format (FastAPI's default is `{detail:[...]}`, so a custom handler is needed);
  - which fields are required and which have defaults;
  - handling of duplicate and unordered spreads;
  - the seed range (0 to 2^32-1);
  - the `/healthz` `version` value;
  - error codes for: publishing a run that is not done, publishing while another publish is in progress, re-requesting a failed run (a content-hash id makes retry impossible), and re-requesting a queued or running run;
  - the mapping of API fields to spec parameter names (`mu_sd`, `tau_scale`, `spreads`);
  - the CORS preflight (OPTIONS) exemption from auth.
* **Rationale & Recommendation**: Add full request and response schemas. State that a `failed` run is reset to `queued` on re-request (or returns 409), and that a queued or running match returns 200.

### M7. Publish has no status contract, and "history" is undefined - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 63, 64, 114, 117
* **Discrepancy Description**: `POST /runs/{id}/publish` returns `{job_id}`, but no endpoint reads job state. `publications` records only successes. Line 114's "history" is never defined. Line 117 speaks of "draft jobs", while line 64 defines `GET /draft` as synchronous. The panel cannot show publish progress or failure (AC-41). The twin records `publish_result` on the job (`jobqueue.py:192`).
* **Rationale & Recommendation**: Add a `jobs(id, kind, run_id, state, error, started_at, finished_at)` table and `GET /v1/jobs/{id}`, with rows in the authorization matrix. State whether draft is synchronous. Replace "history" with the table it means.

### M8. The run execution mechanism is unspecified - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 61, 87
* **Discrepancy Description**: A 180 s hard timeout cannot kill PyMC running in a thread; it needs a child process. The plan also leaves open:
  - whether the queue persists in SQLite;
  - whether "queue (3)" counts the running job;
  - whether publish jobs share the queue;
  - restart recovery (the twin marks interrupted rows failed);
  - the row state after a timeout.
* **Rationale & Recommendation**: Specify the worker design, for example: one child process per run, killed at 180 s, leaving the row `failed` with error `timeout`; a persisted queue; "1 running + 3 queued"; restart marks running rows failed.

### M9. run_id canonicalization is unspecified, and it is unclear whether the seed is hashed - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-style`
* **Affected Scope:** Lines 28, 56, 61; ADR 0014
* **Discrepancy Description**: `run(params, inputs, seed)` treats the seed as separate from params, while `POST /runs` sends it inside the params body. If the seed is left out of the hash, runs with different seeds collide on one id. The plan also gives no canonical JSON rules (sorted keys, float repr, spread order, separators), no byte concatenation order, and no git SHA form.
* **Rationale & Recommendation**: Give the formula as a code line, for example `sha256(canon_json({threshold, spreads(sorted), mu_sd, tau_scale, seed}) || inputs_bytes || git_sha40)`.

### M10. Auth configuration, library and Supabase JWT assumptions are unstated - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 69, 85; ADR 0012
* **Discrepancy Description**:
  - Only `OWNER_SUB` is named. The env vars for the JWKS URL, `iss` and `aud`, and their production values (`<SUPABASE_URL>/auth/v1`, `/auth/v1/.well-known/jwks.json`), are missing.
  - JWKS caching, clock-skew leeway and the JWT library choice are missing.
  - ES256 works only if the Supabase project uses asymmetric signing keys. With the legacy HS256 secret, the JWKS is empty.
  - `aud` is `authenticated` for every Papyrus session (`server.mjs:20`). So the `aud` check does not bind the token to this client: an owner session token from any Papyrus app would pass.
* **Rationale & Recommendation**: List the env vars with example values. Name the library (PyJWT, as in the twin). Reuse `twin/access.py:25-81`: an injectable Verifier, `require: [exp, iss, aud]`, and a startup refusal when settings are missing. Confirm the project's signing algorithm. Add a `client_id` claim check if Supabase OAuth tokens carry one.

### M11. CORS omits the preview origin and would reject Bearer requests if copied from the twin - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 44, 60, 108
* **Discrepancy Description**: CORS allows only production and localhost, but the owner e2e runs on the Tailscale preview origin, so AC-40/41/45 would fail. The twin config (`twin/api.py:103-109`) has `allow_headers=["Content-Type"]` and `allow_credentials=True`. A Bearer `Authorization` header triggers a preflight that this config rejects.
* **Rationale & Recommendation**: Set the allowed origins per environment through an env var (like the twin's `TWIN_EXTRA_ORIGIN`). Use `allow_headers=["Authorization","Content-Type"]`, `allow_credentials=False` and `allow_methods=["GET","POST"]`.

### M12. A per-IP rate limit behind cloudflared sees one IP - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Line 95
* **Discrepancy Description**: Every request arrives from the tunnel container (`compose.yaml:30-37`). So `request.client.host` puts all callers, owner included, in one bucket. The scope (all routes, or 401s only), the library or algorithm, and the response shape are also unstated.
* **Rationale & Recommendation**: Key the limit on `CF-Connecting-IP`, which is safe because the origin is reachable only through the tunnel network (`twin-api-tunnel.md:163`). Name the limiter and its scope.

### M13. The CSP connect-src origins are wrong, and Web Analytics conflicts with AC-34 - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Line 93; spec line 123
* **Discrepancy Description**: The token exchange and JWKS calls go to the Supabase project host (`papyrus-home/lib/supabase.ts:10`), not to papyrus-ai.net. Cloudflare Web Analytics, which the spec relies on for field metrics, loads from `static.cloudflareinsights.com` and posts to `cloudflareinsights.com`. That breaks the CSP as written and also breaks AC-34 ("only static assets from the site origin").
* **Rationale & Recommendation**: List the exact CSP origins. Either drop Web Analytics, or allow its hosts and carve them out of AC-34 explicitly.

### M14. The preview environment is undefined - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 44, 108
* **Discrepancy Description**: The plan does not say:
  - which server serves `web/out` on the box, and on what host and port;
  - how the preview API instance starts (compose profile, port, DB path, test `OWNER_SUB` and JWKS);
  - how the stub deploy command is wired;
  - the production default of `SAFETY_DEPLOY_CMD`;
  - how the AC-42 test stops the API.
* **Rationale & Recommendation**: Specify each item.

### M15. The release tag scheme is undefined - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 64, 94, 109, 117
* **Discrepancy Description**: "Latest release tag" has no naming pattern or ordering rule (semver sort or creation date). The plan also calls it "the release tag", "a release tag" and "last release tag".
* **Rationale & Recommendation**: Fix a glob and sort rule, for example `case-v*` sorted by version. Use one name ("latest release tag") throughout.

### M16. Rollback mechanics and the DB-restore caveat are wrong or ambiguous - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`, `egm-style`
* **Affected Scope:** Lines 57, 110
* **Discrepancy Description**:
  - Redeploying a stored snapshot of a static export still requires `next build`. The plan does not say which `web/` code is rebuilt. The twin rebuilds with the current `web/` (`site.py:305-330`).
  - Restoring the DB copy also loses `publications` rows, which cannot be rebuilt from parameters, and rollback depends on them.
  - Line 110 reads as if the DB is restored on every API rollback.
  - The migration tool, the backup file naming, and where `snapshots/` and `runs.db` live are not stated.
* **Rationale & Recommendation**: State that rollback rebuilds `web/` at the stored `release_tag` with the stored snapshot. Alternatively, store each publication's `web/out` tarball and redeploy it without a build; that is the only way to literally "never recompute" within 5 min. Make the restore conditional ("if the release ran a migration"). Name both data losses, and the recovery from `snapshots/*.json`.

### M17. Deploy artifacts are not specified - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 33, 92, 109
* **Discrepancy Description**: The plan does not specify:
  - the Dockerfile base image and uid;
  - the compose service fields (network, volumes, ports, `cpus`/`mem_limit`; line 92 defers the values to review);
  - the tunnel `config.yml`;
  - the `wrangler.jsonc` content;
  - the token file path and its env var name;
  - the runbook path.
* **Rationale & Recommendation**: Specify each artifact. Most can be copied from the twin (see N20).

### M18. Web routes, static-export dynamic routes and graph rendering are open choices - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 32, 62
* **Discrepancy Description**:
  - There is no URL list.
  - With `output: "export"`, dynamic segments such as `/run/[id]` need `generateStaticParams` at build time, but run ids exist only at runtime.
  - The GSN/CAE rendering approach and library are unchosen. AC-35's "tree" suggests an indented tree.
  - Selection state across the view switch (AC-33) is not covered.
  - So are the `web/copy` module structure, the eslint rule name (`react/no-danger`), the Next.js version and the router choice.
* **Rationale & Recommendation**: List every page path. Use query params for owner pages (for example `/owner/run/?id=`) and `generateStaticParams` from the snapshot for claim pages. Choose the renderer and the router.

### M19. The walkthrough mechanism is undefined - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 30, 47
* **Discrepancy Description**: The plan does not define:
  - the reference syntax in the template;
  - the template engine (a new dependency);
  - number formatting;
  - whether `docs/walkthrough.md` is generated into the repo (which dirties the tree) or committed;
  - which snapshot it renders from;
  - how "no hand-typed figures" is detected;
  - who writes the prose.
* **Rationale & Recommendation**: Specify each item.

### M20. Case context text conflicts with owner-editable parameters - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Line 52; ADR 0005
* **Discrepancy Description**: ADR 0005 makes thresholds and priors context elements of the release-tagged case. The owner can change them for each run. Once a run with a different threshold is published, the context text shows the wrong value.
* **Rationale & Recommendation**: Decide how context nodes render parameter values, for example by templating them from the published run's params.

### M21. Toolchain and dependency versions are not pinned - Severity: Major
* **Reviewer Lens:** `egm-implementation-readiness`, `egm-codebase-details`
* **Affected Scope:** Lines 28-33, 120
* **Discrepancy Description**:
  - No Python, Node or package-manager choice, and no pins for PyMC, PyTensor, PyJWT, jsonschema, FastAPI, Next, Playwright, @lhci/cli, gsn2x, gitleaks, osv-scanner or wrangler.
  - No statement of how these tools get onto the box.
  - No Lighthouse page list or assertion config.
  - Whether the repo is public is left open ("else the fast gate on the box").

  The twin already pins these (`pyproject.toml:11-48`: Python 3.11, fastapi 0.162.2, PyJWT 2.15.1, etc.; `web/package.json`: next 16.4.3, react 19.3.1; Node 22 in `ci.yml:70`; wrangler 4.151.2).
* **Rationale & Recommendation**: Pin the versions, reusing the twin's where they apply. Decide whether the repo is public.

### M22. Runtime prerequisites for PyMC in the container are missing - Severity: Major
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Lines 87, 105
* **Discrepancy Description**: `python:3.11-slim` has no C compiler. Without one, PyTensor falls back to Python mode, which puts the 120 s budget at risk. PyTensor also writes its compile cache under `$HOME/.pytensor`, and in the twin pattern the user's home `/app` is owned by root (`Dockerfile:15-18`).
* **Rationale & Recommendation**: Install `g++` or choose a base image that has it. Set `PYTENSOR_FLAGS=base_compiledir=<writable volume>`.

### M23. Miles needed is listed as a PyMC output and lacks edge cases - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-implementation-readiness`
* **Affected Scope:** Lines 28, 42; ADR 0013
* **Discrepancy Description**: ADR 0013 makes miles needed a closed-form planning approximation, not part of the hierarchical model. Line 28 lists it under the PyMC model, which invites a slow, non-deterministic implementation. The plan also leaves open:
  - the quadrature method and bounds;
  - the bisection bracket;
  - the behaviour when the spread is 0 (σ = 0 in Φ) or k = 0 (ln 0).
* **Rationale & Recommendation**: Split the model row: "PyMC posteriors (ADR 0005)" and "closed-form miles needed (ADR 0013)". Specify the numerics and add edge-case fixtures. Reconsider whether AC-17 and AC-18 need the `slow` marker.

### M24. The performance budget on line 105 contradicts line 49 and the spec - Severity: Major
* **Reviewer Lens:** `egm-style` (Major), `egm-implementation-readiness` (Nit), `egm-codebase-details` (Nit)
* **Affected Scope:** Line 105 vs line 49 and spec line 123
* **Discrepancy Description**: "LCP ≤ 2.0 s p75 on mobile, INP ≤ 200 ms (Lighthouse)" cannot be measured: Lighthouse is a lab tool and reports neither p75 nor INP. Line 49 and the spec correctly use lab LCP, with TBT as the INP proxy and field p75 not gated. The contradiction forces the implementer to choose, so it is graded Major.
* **Rationale & Recommendation**: Replace with "Lab (Lighthouse mobile, median of 3): LCP ≤ 2.0 s, TBT ≤ 200 ms, CLS ≤ 0.1; field p75 observed, not gated." Add the stage-11 screen-reader pass to match the spec.

### M25. "Release" means both a case tag and a launch milestone - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 127, 129
* **Discrepancy Description**: CONTEXT.md defines Release as a git tag of the case. The risk table uses "panel release", "release 1" and "before release" for deployment milestones. Publishing builds from "the latest release tag", so confusing the two has real consequences.
* **Rationale & Recommendation**: Use "launch" or "milestone M1/M2" for deployment milestones. Reserve "release" for case tags.

---

### N1. Undefined jargon and acronyms - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 3, 6, 9, 16, 48, 49, 52, 55, 81, 92, 127
* **Discrepancy Description**: Undefined terms include: grilling, wayfinder map, AV, the box, PKCE, stage 11, holdout, VERIFY.md, G44/U8/G07/G28/G43, research/01, SGO, ADS, STRIDE-lite, ASVS, Librarian, the orchestrator, stage 07, cross-job.
* **Rationale & Recommendation**: Expand each term on first use, or add a short glossary line.

### N2. "no Set-Cookie check" reads as the absence of a check - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 49
* **Discrepancy Description**: The phrase can be read as "there is no Set-Cookie check".
* **Rationale & Recommendation**: Write "e2e check that guest pages return no Set-Cookie header (G07)".

### N3. The diagram suggests that `safetycase build` deploys - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 19-20 vs 109
* **Discrepancy Description**: The B → W edge implies that the build deploys to Workers. Line 109 says deploys happen only through the publish job or `safetycase site publish`.
* **Rationale & Recommendation**: Label the edge "via publish / site publish".

### N4. AC wording drifts from the spec, and the snapshot topic list omits `branches` - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 29, 30, 41
* **Discrepancy Description**: The plan paraphrases spec ACs ("every developed id", "allowlist", "aggregates"). The AC-13 row does not name its test runner. The snapshot topic list on line 29 leaves out `branches`.
* **Rationale & Recommendation**: Use the spec's wording, name the runner (pytest or vitest), and add `branches` to the list.

### N5. The "Where it is checked" column does not always name the gate - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 40, 41, 47
* **Discrepancy Description**: Some rows say "fast gate" or "full gate"; these rows do not.
* **Rationale & Recommendation**: Name fast or full in every row.

### N6. The gitleaks path differs between lines - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 46 vs line 91
* **Discrepancy Description**: Line 46 says `web/out`; line 91 says `out/`.
* **Rationale & Recommendation**: Use `web/out` in both places.

### N7. Line 44 is one 70-word table cell - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 44
* **Discrepancy Description**: One cell describes four separate test fixtures in a single long sentence.
* **Rationale & Recommendation**: Move the fixtures into a "Test fixtures" list and refer to it from the table.

### N8. "Runs are idempotent" names the wrong subject - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 56
* **Discrepancy Description**: It is run creation, not the run, that is idempotent.
* **Rationale & Recommendation**: Write "Run creation is idempotent."

### N9. The authorization table drops a CONTEXT row and mixes vocabulary - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 73-78
* **Discrepancy Description**: The row "Signed-in non-owner: read public pages" from CONTEXT.md is missing. The Allowed column mixes "read", "allow" and "deny 401". Test ids mix formats.
* **Rationale & Recommendation**: Copy the CONTEXT.md rows exactly. Use one verb set and one test-id format. Add the rows for the jobs route (M7).

### N10. "Owner area (paths)" collides with the glossary term Owner - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 24
* **Discrepancy Description**: "Owner" is a glossary term for the signed-in operator, not for code ownership.
* **Rationale & Recommendation**: Rename the column "Code paths".

### N11. Some sentences hide the actor or location - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 57, 89, 108, 114
* **Discrepancy Description**: Line 57 does not say who keeps `snapshots/` or where it lives. Line 89 does not name the "child process". Line 108 does not say whether Playwright runs on the box or against it. Line 114 does not say who runs the synthetic check.
* **Rationale & Recommendation**: Name the actor and the absolute location in each case.

### N12. Vague phrasing - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 95, 111, 114, 120, 128, 129
* **Discrepancy Description**: Examples: "noise on 401"; "owner pages are inert without the API" (AC-43 still redirects); "Errors: none hosted"; "else the fast gate on the box"; an Impact cell that says only "AC-19"; "interview embarrassment".
* **Rationale & Recommendation**: Say concretely what each means.

### N13. The "under 5 min" rollback figure is not verified - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 110
* **Discrepancy Description**: Nothing in the plan checks this figure. The spec checks the 5-minute bound only for publish, at stage 12.
* **Rationale & Recommendation**: Write "target under 5 min, checked at stage 12", or drop the figure.

### N14. One thing has several names - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 6, 52, 125
* **Discrepancy Description**: The plan says "collision-rate branch" where the spec says "in-service operational branch". It says "ticket 1" where ADR 0014 says "case-model ticket".
* **Rationale & Recommendation**: Use the glossary and spec names throughout.

### N15. The synthetic post-publish check is under-specified - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Line 114
* **Discrepancy Description**: The plan does not say who runs the check, how long it waits (Cloudflare cache delay), or what happens on a mismatch.
* **Rationale & Recommendation**: Specify all three, including whether a mismatch fails the job.

### N16. The personal-data inventory omits client IP - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 99-101
* **Discrepancy Description**: The per-IP rate limit (and possibly logs) hold client IPs and the `CF-Connecting-IP` header, but the inventory does not list them.
* **Rationale & Recommendation**: Add a row for client IP with its purpose, retention and deletion path.

### N17. AC-41 is listed in two AC-home rows - Severity: Nit
* **Reviewer Lens:** `egm-implementation-readiness`
* **Affected Scope:** Lines 44, 45
* **Discrepancy Description**: Two homes are fine, but the plan does not say which part of AC-41 each row covers.
* **Rationale & Recommendation**: State the integration scope and the e2e scope explicitly.

### N18. The Workers custom domain creates a second DNS record - Severity: Nit
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Line 109
* **Discrepancy Description**: `custom_domain: true` (`wrangler.jsonc:8`) makes wrangler create the DNS record for `safety-argument.papyrus-ai.net`. Line 109 names only `safety-api` for operator approval. The token also needs Workers Scripts edit plus route/custom-domain permission (`site-auto-publish.md:15`).
* **Rationale & Recommendation**: List both DNS records for approval, and state the token's required permissions.

### N19. SQLite backup and publications key - Severity: Nit
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Line 57
* **Discrepancy Description**: Copying the database file under WAL mode can produce an inconsistent copy. `publications` has no primary key.
* **Rationale & Recommendation**: Use `Connection.backup()` or checkpoint first. Give `publications` a key.

### N20. Missed deploy reuse from the twin - Severity: Nit
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Lines 92, 109
* **Discrepancy Description**: The twin already has these parts:
  - the pinned cloudflared image digest (`compose.yaml:29-31`);
  - a dedicated tunnel config dir;
  - the Python healthcheck (`compose.yaml:22-27`);
  - the uid 10001 user and bind-mount chown;
  - `cpus`/`mem_limit` keys (`compose.yaml:11-12`).

  Also, the "Pages twin.papyrus-ai.net" wording in the twin tunnel runbook (line 104) is stale.
* **Rationale & Recommendation**: Copy these parts, give concrete values on line 92, and do not copy the stale wording.

### N21. Playwright webkit and firefox need system packages on the box - Severity: Nit
* **Reviewer Lens:** `egm-codebase-details`
* **Affected Scope:** Lines 43, 120
* **Discrepancy Description**: `playwright install --with-deps` needs sudo, which only the operator runs. The papyrus-home e2e uses a system Chrome only (`e2e/run.mjs:1-4, 32`).
* **Rationale & Recommendation**: Make this an operator setup step. Also name the commands and versions for gitleaks and osv-scanner.

## Out-of-target edits implied

- **spec.md line 173:** change auth tests to use the test JWKS fixture, not the papyrus-home stand-in (B8).
- **ADR 0003 vs ADR 0014:** settle how defeaters are encoded, either the GSN v3 dialectic extension or `x-` keys (M2).
- **ADR 0005:** decide how context text renders owner-editable parameters (M20).
- **papyrus-home cross-job ticket:** OAuth client registration and the `data/firstParty.ts` entry (B7).
