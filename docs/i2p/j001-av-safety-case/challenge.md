# Challenge: J001 (EGM round 1, 2026-12-08)

Reports in `egm/`:
- `zoom_out_report.md`: 0 blockers, 8 majors, 6 nits
- `comprehension_report.md`: 0 blockers, 12 majors, 12 nits
- `critic_report.md`: 2 blockers, 34 majors, 23 nits
- `implementation_readiness_report.md`: 9 blockers, 25 majors, 21 nits

Many findings repeat across these reports. They are grouped below into themes. Each theme gets one disposition: **fix now** (edit the plan, spec or ADR), **research** (a fact is needed first), **ticket** (handled in stage 07), **needs operator**, or **reject**. Report ids use these prefixes: Z = zoom-out, C = comprehension, K = critic, R = readiness.

| # | Theme (source ids) | Disposition | Resolution |
|---|---|---|---|
| T1 | Run identity, release tag and publish do not connect: which case, inputs and SHA a run uses; whether publish re-runs (Z1, C1, K-B1, R-B5, K-M15) | fix now | ADR 0015: a run executes against one git ref (a release tag, or main for a draft) checked out into a fresh export. `run_id` = hash of the canonical parameters and the commit SHA, which covers code, case and inputs. Only runs on the latest release tag can be published. Publishing reuses the stored results and never re-runs. Failed runs can be retried, which replaces the failed row. |
| T2 | `build` contains the 120 s model, so the Mac and CI cannot get a snapshot cheaply (Z3, R-B5) | fix now | Split the command: `safetycase run` (the model, on the box only) and `safetycase assemble` (fast: case plus a stored results file, producing the snapshot). The baseline results file is committed (`data/runs/<run_id>.json`), so the Mac, CI and the web build use `assemble` only. |
| T3 | The publish job runs inside the API container on a "read-only" clone: no Node, wrangler or token there, unlike the twin prior art (Z2, C6, R-B3, R-B4) | fix now | Follow the twin's prior art. The API only writes job rows. A separate host worker (its own compose service holding the writable clone, Node, wrangler and the token file) exports the tag, runs the model or assembles, builds and deploys. A `jobs` table and `GET /v1/jobs/{id}` let the owner see progress and failures (C7). |
| T4 | Status rule gaps: an undeveloped strategy or empty support counts as supported; the top claim is always unsupported (K-M2, K-M3, C2) | fix now | An empty support set is `unsupported`; an undeveloped strategy is `unsupported`. The top claim is unsupported by design, and AC-28's headline says so: "Top claim: not yet supported. 3 of 4 branches are deliberately undeveloped. Developed branch: x of 9 claims supported." |
| T5 | Defeater encoding: ADR 0003 says GSN v3 dialectic, ADR 0014 says `x-` keys; gsn2x never sees defeaters (K-M7, C8, R) | fixed | ADR 0016: a separate `defeaters.yaml` ledger. research/09; gsn2x `src/gsn.rs` `deser_additional` was spot-checked at source (it stringifies unknown keys and swallows errors). |
| T6 | Snapshot shape undefined (R-B2) | ticket | The first ticket after ticket 0 delivers `schema/snapshot.schema.json` as the contract, reviewed before any viewer ticket. The plan names its top-level sections. |
| T7 | The model spec is too thin for byte-identical reruns or a recovery test; Monte Carlo error decides claims near the threshold (R-B6, K-M10) | fixed (operator) | `docs/model-spec.md` accepted: p − 2·MCSE ≥ threshold, labelled "too close to call" within 2·MCSE; AC-15 exposure raised to 100×. |
| T8 | Owner auth flow unspecified; papyrus-home's `/sign-in?next=` does not hand over a token; the stand-in tokens are unsigned; ES256 is unverified (R-B7, R-B8, K-M17) | fixed + operator gate | ADR 0017: OAuth 2.1 code + PKCE through papyrus-home `/oauth/consent`. Operator gates: enable ES256 signing keys (the project default is HS256) and register the OAuth app. Tests use our own ES256 JWKS. |
| T9 | A strict CSP breaks the Next static export; a memory-only token expires during a demo (Z5, R-B9) | fixed | ADR 0018: a post-build hash CSP in `_headers`, with a gate test. supabase-js auto-refresh keeps the in-memory session alive; a reload means signing in again (accepted). |
| T10 | Data existence: per-city × outcome counts and miles; human VRU shares (K-M12, C11, C12) | fixed (operator) | Benchmark: Kusano 2025 Table 4 dynamic-adjusted is primary; Scanlon 2024 static is the like-for-like sensitivity. VRU: the hub's all-locations counts are used, and per-city VRU is a recorded residual defeater. All 9 cells exist in Kusano et al. 2025 (arXiv 2505.01515, Table 3 counts, Table 4 benchmarks). I checked them against the PDF text. Which benchmark to use (Kusano's dynamic-adjusted or Scanlon 2024 static) needs the operator. VRU (research/07): no per-city VRU split exists publicly. Waymo's hub gives only all-locations VRU counts. CA CCRS is public domain (licence checked via the CKAN API), and AZ ADOT returned 403. Proposal: the risk-transfer defeater uses the hub's all-locations counts, and per-city VRU stays a recorded residual. The SGO CSV is linked as raw evidence (HTTP 200 checked). |
| T11 | No release split: auth blocks the public site (Z4, K-M18) | fixed (operator) | Accepted: R1 = public site, case, model and viewer (AC-1–35, 42, 47); R2 = owner panel, auth, draft (AC-36–41, 43–46). |
| T12 | The full gate runs Playwright and Lighthouse on the production box (Z7) | fix now | GitHub Actions (public repo, free) runs the full gate except the `slow` model tests. The box runs only `slow` and preview. If Actions is refused, the box runs everything. |
| T13 | How the GSN and CAE views are rendered (Z8) | ticket | Stage 06 (experience) decides the rendering library and layout. |
| T14 | No alternatives section; some ADRs list no rejected options (K-B2) | fix now | Add "Alternatives considered" to spec.md, covering ADRs 0002, 0006, 0009, 0013 and 0014. 0009, 0013 and 0014 also get their own sections. |
| T15 | Undefined terms: residual/closed, μ/τ/spread/RR, the box, Librarian, Papyrus, operator vs owner, symbol clash on m, acronyms (C3, C4, C9, C10, C-nits) | fix now | Add a short "Terms" preamble to the spec linking CONTEXT.md and adding the missing glossary entries. Defeaters use the statuses `eliminated`, `open` and `residual`; "closed" means eliminated or residual. Miles are written `M`; Baconian counts stay m\|n. |
| T16 | Performance budget lines contradict each other (C5, Z nit) | fix now | The plan's budgets line is aligned to lab LCP, TBT and CLS. |
| T17 | ODD coverage mechanism (C12) | fix now | Evidence elements carry `x-odd: {dimension: value}`. The grid is one list per dimension (not a cross-product), and a cell is covered when evidence names it. The ODD cells come from the inputs, so they carry sources. |
| T18 | Queue, cursor paging and rate limits are over-built (Z6, Z nits) | fix now | Drop the queue: one run at a time, so a busy API returns 409. Drop paging: the newest 100 runs are returned. Keep only Cloudflare's rate-limiting rule. |
| T19 | Runs orphaned by a restart; how runs are killed (Z6) | fix now | The worker marks rows still `running` as `failed: interrupted` at start-up. The hard timeout kills the subprocess. |
| T20 | No ticket list (R-B1) | reject | That is stage 07's output, not the plan's. |
| T21 | Rollback simplification: `wrangler rollback`; auto-rollback on hash mismatch (Z nits) | fix now | Use `wrangler rollback` for the site, and roll back automatically when the post-publish hash check fails. |

Style nits: the zoom-out and critic style nits are applied where they touch text this round edits; the rest are rejected as cosmetic.

## Budget
EGM rounds: 1/2. Redo cycles: 0/2. Research 06–11 is done.

Operator answers 2026-12-08: release split R1/R2, Kusano dynamic benchmark, MCSE rule, AC-15 at 100×, VRU aggregate + residual, ADRs 0009/0013/0015–0018 accepted.
