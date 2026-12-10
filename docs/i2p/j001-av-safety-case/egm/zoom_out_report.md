# Goldfish Review Report

**Target:** `docs/i2p/j001-av-safety-case/plan.md` (`1-129`, full file)
**Stage:** 5 (Initial Zoom Out) · **Mode:** REVIEW
**Context given to reviewers:** spec.md, decision.md, CONTEXT.md, ADRs 0001-0014

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` | completed |
| `egm-inventive-catalyst` | completed |

**Severity breakdown (after deduplication):** Blocker 0 · Major 8 · Nit 6

**Overall verdict:** pass with changes. Both reviewers found the plan basically sound and serving the spec and ADRs. The things they called right-sized: the single snapshot contract between modules, the static guest site that does not depend on the box, JWKS verification with no roles table, content-hashed idempotent runs, the `x-` key strategy and its fallback, testing gsn2x first at ticket 1, shipping the public site before the OAuth client exists, and the walking skeleton. The findings below fall into three groups: an unclear data flow between runs and release tags, a publish path that contradicts itself and has too much attached to it, and more operational machinery than one owner on a deadline around 2026-12-25 needs.

Note: the repo has no code yet (only `.claude/hooks`), so there was nothing to reuse. The road-digital-twin runbooks cited by ADR 0010 were not in the supplied context, so no reviewer could check whether the twin really runs `next build` inside its API container.

---

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. It is not specified which case, inputs and code a run uses, so a published page can mix sources - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst` (merged)
* **Affected Scope:** `Lines 28-29` (model, snapshot rows), `Lines 56-57` (Data model), `Lines 61-63` (API contracts), `Lines 116-117` (Repo on the box)
* **Discrepancy Description**: `run_id` hashes params, the inputs bytes and "git SHA", but the plan never says whose SHA that is (the API image, main on the box clone, or the latest release tag). It also never says which `inputs.yaml` and `case.yaml` an API run reads. `inputs.yaml` is evidence data and lives in git with the argument. So a run computed from one commit can be published against a different release tag (ADR 0011). The page would then show fleet counts and miles from the tag beside posteriors computed from other inputs, even though every number still "has a source". This undermines the Traceability metric in decision.md. `runs.statuses` (L57, AC-39) depend on defeaters, which are case content, so the AC-40 comparison can end up comparing statuses computed against two different cases. And because the whole-repo SHA is part of the hash, any commit (even a walkthrough typo fix) causes a cache miss, which weakens the idempotency ADR 0014 describes.
* **Rationale & Recommendation**: Fix the data flow in the plan. Minimal version (zoom-out): "API runs use the inputs and case at the latest release tag. `git_sha` = that tag's commit. Statuses are recomputed at publish from the tag plus the results." Fuller version (catalyst): make a run a pure function of (model code tree hash plus lockfile hash, inputs hash, params) and store all three on the run row. Evaluate claim statuses separately as (results × case version): the release tag for guests and AC-40, main for the draft. Add a publish guard that refuses when the run's inputs hash differs from the tag's `inputs.yaml` hash, and have the panel offer a re-run. The catalyst suggested treating this as a Blocker because of the Traceability metric. It is triaged Major here because one paragraph in the plan fixes it, but it should be settled before tickets are cut.

### 2. The publish job contradicts itself and puts the deploy toolchain and credential in the internet-facing API - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst` (merged)
* **Affected Scope:** `Line 18` (Architecture sketch), `Line 63` (`POST /runs/{id}/publish`), `Lines 89, 92, 94` (threat rows), `Lines 116-117` (Repo on the box)
* **Discrepancy Description**: (a) The clone is mounted read-only, yet the jobs run `git fetch --tags`, which writes to `.git`. (b) The plan says "no working-tree edits", but checking out a tag and running `next build` (`.next/`, `out/`) both write to the working tree. (c) Running `next build` and `wrangler deploy` inside `safety_api` means that one image needs Python, PyMC, Node, the web `node_modules` and wrangler, which the plan never says. That container also has CPU and memory limits to protect Librarian (L92), so either `next build` gets killed or the limits get loose enough to stop protecting the box. (d) The ASVS L2 auth boundary now also holds the Cloudflare token, defended only passively (mode 600, a log test). (e) The site that a publish ships is never gated, and every publish rebuilds the whole site even though only `snapshot.json` changes.
* **Rationale & Recommendation**: Define the mechanism. Use a writable bare or mirror clone in a data volume. For each job, `git worktree add` or `git archive <tag>` into a temp dir, build there, then delete it. Take the deploy work out of the API. The API only writes the snapshot or a `publish_jobs` row. A separate one-shot `safety_publisher` compose service (or script) with its own limits holds Node, wrangler and the Cloudflare token. That keeps the API image Python-only and the credential off the authenticated surface. Optional further step: build and full-gate the web shell once per release tag and store it, so a publish is just assemble, validate, drop in `snapshot.json`, and `wrangler deploy`. The shipped pages are then exactly the gated ones. The cost is that numbers render client-side from `snapshot.json`; preload it and use fixed-size skeletons to protect LCP and CLS.

### 3. The single `build` command puts the 120 s sampler inside every build - Severity: Major
* **Reviewer Lens:** `egm-inventive-catalyst`
* **Affected Scope:** `Line 28` (model "via build (S1)"), `Line 30` (walkthrough build step), `Line 108` (Environments), `Line 120` (Walking skeleton)
* **Discrepancy Description**: S1 is "case + inputs in, snapshot out", and that includes the model run. But the Mac and the fast CI gate must not run the model. So the plan does not say how the Mac, CI, `next build`, the AC-47 walkthrough check and the publish job get a snapshot without sampling.
* **Rationale & Recommendation**: Split the command into `safetycase run` (expensive, box only, writes a content-addressed results file, marked `slow`) and `safetycase assemble --results <file>` (pure and fast: case at a ref plus results gives the snapshot). Commit the published run's results as a fixture for the Mac, CI and the web build, with a fast-gate check that its `run_id` matches the latest publication. This also makes AC-41's "rebuild from the release tag plus that run" literally true, with no hidden re-sampling. Cost: a results-file schema that has to be versioned.

### 4. The plan is not cut into releases, and the deadline is about 17 days away - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** whole plan, especially `Lines 119-120` (Walking skeleton) and `Line 127` (Risks)
* **Discrepancy Description**: The plan builds everything as one destination: S1, PyMC, diff, walkthrough, 6 public and 3 owner pages, FastAPI with JWT, async runs, publish, tunnel, 3-browser Playwright and Lighthouse. "Public site ships first (release 1)" appears only as a risk response. The auth and publish work could hold up the artifact interviewers actually see: the public viewer plus the walkthrough.
* **Rationale & Recommendation**: Make the split part of the plan's structure. Release 1: S1 plus the public static site, deployed by hand with `safetycase site publish` (AC-1 to 35, 42, 46, 47; J-1 to J-4). Release 2: API, owner panel, draft (AC-36 to 41, 43 to 45; J-5 to J-7; the papyrus-home dependency). Assign each ticket to a release so that release 2 can slip without affecting release 1.

### 5. A strict no-inline-script CSP and a memory-only token do not fit a static Next.js export or a live demo - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst` (merged)
* **Affected Scope:** `Lines 15-16` (OAuth edge), `Line 93` (threat row "Owner token in the browser"), `Line 102` (access token)
* **Discrepancy Description**: A Next.js App Router static export emits inline bootstrap scripts, and nonces need dynamic rendering, which Workers static assets do not have. So "no inline script" plus `csp_header_present` either breaks hydration or needs a hash-generation step the plan does not mention. A memory-only token dies on every reload or full-page navigation. The plan says nothing about refresh or expiry (Supabase access tokens last about an hour by default), so a demo for J-5 or user story 15 can hit a 401 partway through. supabase-js uses localStorage by default, so memory-only needs custom session handling. The plan also does not say where the PKCE verifier survives the redirect.
* **Rationale & Recommendation**: Decide and write down two things. CSP: either (a) a post-build step that writes script hashes into `_headers`, or (b) allow `'unsafe-inline'` in `script-src` while keeping strict `connect-src`, `default-src` and `frame-ancestors`, recorded as an accepted risk (the site has no user input). Token storage: sessionStorage is a reasonable middle ground. Alternatives: a silent `prompt=none` re-auth against papyrus-ai.net (if papyrus-home supports it), or a backend-for-frontend with an HttpOnly cookie on the API. The BFF is the strongest against XSS, but it makes the API a confidential client with a secret on the box, which contradicts ADR 0012 and would need an ADR change. Also specify refresh behaviour and where the PKCE verifier is kept.

### 6. Run execution is over-built in some places and under-specified in others - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (Nit leaning Major), `egm-inventive-catalyst` (Major), merged
* **Affected Scope:** `Line 57` (`runs.state`), `Lines 61-62` (`POST /runs` queue of 3 and 429, cursor pagination), `Line 87` (threat row "Run parameters")
* **Discrepancy Description**: A queue of 3, four states, and cursor pagination of 50 per page are built for one person who will make a few dozen runs. Async 202 plus polling is justified, because Cloudflare's roughly 100 s proxy timeout is shorter than a 120 s run. A queue is not. At the same time, the plan never says where the CPU-bound run executes or how the 180 s timeout is enforced. A thread cannot be killed, and an in-process task blocks the API. After an API restart, `queued` or `running` rows stay that way forever.
* **Rationale & Recommendation**: Allow one run at a time and return 409 while one is in progress. Drop the queue and its test. Return the full run list with no cursor. Run each job as a subprocess the parent kills at 180 s, with the parent writing the state transition. On startup, mark orphaned `running` rows `failed` with `error: "interrupted"`, and test it (`test_restart_marks_running_failed`). The reviewers disagreed here: the catalyst would keep a queue backed by SQLite rather than drop it. Dropping it is the simpler choice and fits the scope.

### 7. The full gate runs heavy browser and Lighthouse work on the production box - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst` (merged)
* **Affected Scope:** `Lines 42-44, 49` (AC homes), `Line 108` (Environments), `Line 120` (Walking skeleton), `Line 126` (Risks)
* **Discrepancy Description**: Playwright on three browsers with axe, Lighthouse (3 runs per page), `next build`, gitleaks, osv-scanner and PyMC all run on the box that hosts Librarian production. decision.md lists that as a risk, and ADR 0008 keeps guests off the box for exactly that reason. Only the API container has limits. The stated reason for using the box (AC-16 same-host determinism and the 120 s budget) applies only to the model tests.
* **Rationale & Recommendation**: Run Playwright, axe, Lighthouse CI, gitleaks, osv-scanner, `next build` and the owner-flow e2e in GitHub Actions (free for a public repo), against a locally served `web/out` and a local API with the stand-in JWKS and stub deploy. Keep only the `slow` model tests (and anything that needs Tailscale) on the box, run under `systemd-run` CPU and memory limits or a limited container. Give `scripts/gate.sh` a mode for each place. Lighthouse on shared runners varies more, so the median of 3 and an assert margin may be needed.

### 8. The plan does not say how the GSN and CAE views are rendered - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `Line 32` (Modules table, `web` row)
* **Discrepancy Description**: The argument views are likely the largest single piece of web work. The plan does not choose between a graph layout library, the gsn2x SVG (named as the "SVG fallback" in decision.md), and an accessible indented tree. AC-35 (every claim node in tab order) and AC-33 (keep the selection across views) point toward a tree list.
* **Rationale & Recommendation**: Pick the simplest option that meets the ACs. For example: both views as the same keyboard-navigable nested list, styled per notation, with CAE block-type badges on strategies, and the gsn2x SVG optionally embedded as a static diagram. Rule out a custom graph-layout engine explicitly.

### 9. Rate limiting is applied twice - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `Line 95` (threat row "API")
* **Discrepancy Description**: There is both a Cloudflare rate-limiting rule and an in-app per-IP limit of 20 per minute. Behind cloudflared, the peer IP is the tunnel, so the in-app limit does nothing without `CF-Connecting-IP` handling. JWT verification against JWKS is already cheap.
* **Rationale & Recommendation**: Keep the Cloudflare rule. Drop the in-app limiter and `test_rate_limit_429`.

### 10. Site rollback could use `wrangler rollback` - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `Line 57` (stored snapshots), `Line 110` (Rollback)
* **Discrepancy Description**: Redeploying a stored snapshot still means running `next build` and `wrangler deploy` again. Workers already keeps versions, assets included, and supports instant rollback.
* **Rationale & Recommendation**: Use `wrangler rollback` for the under-5-minute target. Keep `publications` and the snapshot files as the audit record ADR 0011 asks for and as the fallback. Add a one-line note to ADR 0011.

### 11. The post-publish check only records failures - Severity: Nit
* **Reviewer Lens:** `egm-inventive-catalyst`
* **Affected Scope:** `Line 114` (Observability), `Line 110` (Rollback)
* **Discrepancy Description**: A mismatch between the live `snapshot.json` hash and the recorded one is only written to history. Guests can be served a wrong snapshot until the owner happens to look.
* **Rationale & Recommendation**: Retry within the AC-41 5-minute window. If the hash still does not match, roll back automatically to the previous good publication and show "publish reverted" in the panel. The retry window has to cover CDN propagation so a slow cache does not trigger a false rollback.

### 12. The migration and restore story is both heavier than needed and loses publication history - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst` (merged)
* **Affected Scope:** `Line 57` (Data model), `Line 101` (deletion path), `Line 110` (Rollback)
* **Discrepancy Description**: "Expand, then migrate, then contract" is boilerplate for a single-user SQLite file. Separately, restoring the pre-migration copy loses rows, and the plan accepts this because "runs are reproducible from their parameters". But those parameters, and the `publications` history that rollback relies on, are in the lost rows. The `snapshots/<run_id>-<tag>.json` files survive on disk.
* **Rationale & Recommendation**: Shorten the text to "one initial schema; copy `runs.db` aside before any schema change". Treat the snapshot files as the source of truth for publications, and rebuild missing `publications` rows (and published runs' params) from them at startup. Snapshot file names and contents must stay parseable across schema versions.

### 13. Performance budgets do not match the spec or the AC homes - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `Line 105` vs `Line 49`
* **Discrepancy Description**: L105 states "LCP ≤ 2.0 s p75 on mobile, INP ≤ 200 ms (Lighthouse in the full gate)". Lighthouse cannot measure p75 or INP. L49 and the spec use lab LCP, TBT as the lab proxy for INP, and CLS.
* **Rationale & Recommendation**: Make L105 match L49 and the spec. Field p75 values are not gated.

### 14. Small gaps - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (with a related note from `egm-inventive-catalyst`)
* **Affected Scope:** `Lines 28, 30, 44, 122-129`
* **Discrepancy Description and Recommendation**:
  * L28: `run(params, inputs, seed)` passes the seed twice, since `params` already contains it. Remove the separate argument.
  * L30: say whether `docs/walkthrough.md` is committed or generated at build time. If it is committed, the gate should fail on drift.
  * Risks (L122-129): add "model run exceeds 120 s". A run can mean up to 3 outcomes × 5 spreads of NUTS fits, plus pytensor's cold compile (often 10-30 s per subprocess). Mitigations: a persistent compile-cache volume, and fitting all spreads in one compiled model.
  * L44: environment-variable names (`NEXT_PUBLIC_PAPYRUS_AUTH_URL`, `SAFETY_DEPLOY_CMD`) are ticket-level detail. It is acceptable to keep them.
