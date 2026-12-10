# Feature Specification: AV safety case (structured safety argument)

**Feature Branch**: `001-av-safety-case`

**Created**: 2026-12-08 (migrated from `docs/i2p/j001-av-safety-case/spec.md` on 2026-12-08)

**Status**: Draft (migrated; stage 05 challenge round 1 done)

**Input**: Operator brief, 2026-12-02. Decision: `docs/i2p/j001-av-safety-case/decision.md`. Terms: `CONTEXT.md`. ADRs: `docs/adr/`. Constitution: `.specify/memory/constitution.md`.

## Terms
Domain terms are defined in `CONTEXT.md`: claim, strategy, evidence, defeater and its statuses (`eliminated`, `open`, `residual`; "closed" means eliminated or residual), Baconian m|n, RR (fleet rate / benchmark rate), benchmark spread (sigma = ln(1 + spread)), mu and tau (mean and spread across cities of the log rate ratio, ADR 0005), ODD, SPI, VRU (pedestrian, cyclist or motorcyclist), SGO (NHTSA Standing General Order crash reports), rider-only miles (written M, to avoid a clash with m in m|n), MCSE (Monte Carlo standard error of a posterior probability p, defined in FR-015). An **undeveloped branch** is a branch whose strategy is marked undeveloped; an SPI (leading or lagging, with its threshold) is a Context element on the monitoring branch. Project terms: the **operator** is the person building this project, who is also the **owner** persona. **The box** is the operator's self-hosted Linux server, which also hosts another project's production (Librarian, `sme_*` services). **Papyrus** is the operator's shared account service at papyrus-ai.net (Supabase Auth); **papyrus-home** is its site's repo.

## Destination
A guest opens the public site on desktop or phone and follows an illustrative GSN safety case for a robotaxi fleet. They see the top claim and its four branches, and drill into the developed collision-rate branch. For each city x outcome claim they see its acceptance criterion, evidence and sources, the model and calculations behind it, and its defeaters and coverage. They can view the same argument as CAE, and see which standard clauses each part of the argument addresses, partly addresses or leaves as a gap. The owner signs in with the Papyrus account, changes model parameters, starts a run, sees how claim statuses change, publishes a run, and views the draft case against the last release. Every number on the site traces to a cited source or a reproducible run.

## Problem and Solution
**Problem.** AV safety employers ask for hands-on safety-case experience (GSN/CAE, UL 4600, SOTIF). The operator's expertise is quantitative safety statistics, but no artifact shows it inside a structured safety argument. Interviewers need something to probe in depth. Recruiters need a headline readable in seconds.

**Solution.** A machine-readable safety case (YAML, GSN v3) and a build that validates it and computes its evidence. The build runs a hierarchical Bayesian model comparing fleet crash rates with human benchmarks, using cited public numbers. It derives claim statuses, the defeater ledger, three coverage measures and a standards trace, and writes one snapshot. A public viewer renders the snapshot. An owner-only control panel, backed by a small API on the box, re-runs the model with new parameters and publishes runs.

## Release
- **R1**: P1 + P2 (J-1 to J-4) plus the Standards view. The public site, case, model and viewer. FR-001 to FR-034, FR-044 to FR-054, FR-057 to FR-059, FR-062, FR-063, and the deploy part of FR-056. R1 success criteria: SC-001 to SC-013, SC-015, and SC-016 for J-1 to J-4 and J-8 (SC-005, gitleaks, applies from ticket 0).
- **R2**: P3 (J-5, J-6, J-7). The owner panel, auth and draft. FR-035 to FR-043, FR-055, FR-060, FR-061, and the draft part of FR-056. R2 success criteria: SC-014, and SC-003 and SC-016 for the owner pages and J-5 to J-7.
- **R3**: an STPA slice (FR-052). Deferred: the target branch is chosen at R3 planning. Not specified further here.

Operator decision, 2026-12-08 (challenge T11): R1 public site, R2 owner panel. ADR 0022 adds the Standards view to R1 and the STPA slice to R3.

## Test seams
Agreed with the operator, 2026-12-08:
- **S1, the build command (primary).** Case YAML and sourced inputs in; one snapshot JSON out. Covers well-formedness, statistics, statuses, ledger, coverage, traceability and diff.
- **S2, the API HTTP boundary.** Covers auth, parameter validation, runs and publishing.
- **S3, browser e2e on the built site**, at 1280x800 and 375x667. Covers the journeys and accessibility.
Stage-11 judges (SC-007 to SC-009) check what no automated seam can.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Follow the argument to a claim (Priority: P1) (J-1)

An AV safety interviewer on desktop asks: "Show me how you argue the fleet's collision risk is acceptably low, and where the argument is weak." Optimal path: 6 steps.

**Why this priority**: it is the core of the product and what interviewers probe. Without it nothing else has value.

**Independent Test**: build the shipped case, open the built site at 1280x800, reach a city x outcome claim from home in 6 steps, and read its criterion, evidence, posterior and the residual-doubt list for its branch.

**Acceptance Scenarios**:
1. **Given** the shipped case, **When** the build runs, **Then** it passes every well-formedness check and emits one snapshot (FR-001 to FR-011).
2. **Given** a guest on the home page, **When** they open Argument, expand the in-service branch and select a city x outcome claim, **Then** they see its text, status, context, evidence with source links, and defeaters (FR-029).
3. **Given** a rate-ratio claim, **When** it is shown, **Then** it also shows fleet count, rider-only miles, benchmark rate with source, and posterior median, interval and P(RR < 1) per spread (FR-030).
4. **Given** the methodology page, **When** opened, **Then** it shows model, priors, acceptance rule, spread set and sources linked to primary URLs (FR-031).
5. **Given** any step of the journey, **When** the guest follows a link, **Then** there is no dead end.

---

### User Story 2 - Recruiter reads the headline on a phone (Priority: P1) (J-2)

A recruiter on a phone asks: "What is this and is it credible?" Optimal path: 2 steps.

**Why this priority**: the recruiter decides in seconds whether to forward the candidate. It is a separate entry point to the same site.

**Independent Test**: open the home page at 375x667 and read the first viewport without scrolling.

**Acceptance Scenarios**:
1. **Given** a guest at 375x667, **When** home loads, **Then** the first viewport shows what the case is, the top-claim status framed as deliberate, a results line counting the nine claims by status, and the text "illustrative case on public data, not any company's safety case" (FR-028).
2. **Given** a guest at 1280x800, **When** home loads, **Then** the same four items are in the first viewport (FR-028).
3. **Given** the box is down, **When** a guest loads the site, **Then** it still renders from the static snapshot (SC-004).

---

### User Story 3 - Confidence and what would change my mind (Priority: P2) (J-3)

An interviewer asks: "How confident are you, and what would change your mind?" Optimal path: 4 steps.

**Why this priority**: it shows how doubt is handled, which is the second thing interviewers probe after the argument itself.

**Independent Test**: open the confidence page and find the ledger, m|n per branch, residual doubts and miles needed for the serious-injury claims.

**Acceptance Scenarios**:
1. **Given** the build, **When** it runs, **Then** every defeater has type, target, status and a non-empty reason (FR-021).
2. **Given** the confidence page, **When** opened, **Then** it shows the ledger, m|n per branch, residual doubts and miles needed per unsupported claim (FR-032).
3. **Given** an unsupported rate-ratio claim whose criterion fails, **When** shown, **Then** it reports exactly one of: not attainable at the current rate; not attainable because benchmark uncertainty dominates; or the additional miles (FR-017).
4. **Given** a branch with no identified defeaters, **When** shown, **Then** it reads 0|0 with "no defeaters identified" (FR-022).

---

### User Story 4 - Same argument in CAE (Priority: P2) (J-4)

An interviewer asks: "Show me the same argument in CAE." Optimal path: 2 steps.

**Why this priority**: interviewers ask about both notations; it is cheap once the snapshot exists.

**Independent Test**: open Argument, switch to the CAE view, and compare claim ids with the GSN view.

**Acceptance Scenarios**:
1. **Given** the Argument page, **When** the guest switches to CAE, **Then** the same claim ids render and each strategy shows its block type (FR-033, FR-011).
2. **Given** a selected claim, **When** the view switches, **Then** the claim stays selected and in view (FR-033).

---

### User Story 5 - Trace the argument to standards (Priority: P2) (J-8, new from ADR 0022)

An interviewer asks: "How does your argument map onto UL 4600 and SOTIF?" Optimal path: 2 steps (home, Standards).

**Why this priority**: interviewers probe the mapping to clauses; the operator asked for the analysis tied to clauses (2026-12-08). It is generated from the case, so it adds no second source of truth.

**Independent Test**: open `/standards`, pick a standard, and check that each row shows a clause number, official title, the elements that address it, partly address it or leave a gap, and a verification level.

**Acceptance Scenarios**:
1. **Given** the snapshot, **When** the Standards view loads, **Then** one coverage matrix per standard in scope is shown (FR-047).
2. **Given** a matrix row, **When** read, **Then** it shows clause number, official title, relation and verification level, and never clause text (FR-048, FR-050).
3. **Given** a row whose level is `TOC` or `SECONDARY` that the operator has not checked, **When** shown, **Then** it is labelled as such; a `SECONDARY` row shows its source (FR-048).
4. **Given** any page, **When** scanned, **Then** the words "conforms to" and "compliant with" are absent, and the view states that it is an illustrative trace, not a conformance assessment (FR-049).

---

### User Story 6 - Change a parameter, run, publish (Priority: P3, R2) (J-5)

The owner, signed in on desktop: "Raise the acceptance threshold to 0.99, re-run, and publish if the claims still hold." Optimal path: 6 steps.

**Why this priority**: it lets the operator show live effects of assumptions in an interview, but guests get full value without it.

**Independent Test**: with a test JWKS and a stub deploy command, sign in as owner, start a run, open it, compare statuses, publish, and see the new run id on a signed-out load.

**Acceptance Scenarios**:
1. **Given** parameters inside the allowed ranges, **When** the owner submits, **Then** the API returns 202 with a run id, or 200 with the existing id for an identical run (FR-037).
2. **Given** parameters outside the ranges, **When** submitted, **Then** the API returns 422 naming each bad field and starts no run (FR-037).
3. **Given** a finished run, **When** the owner opens it, **Then** each claim's status shows next to its status in the published run, with differences highlighted (FR-039).
4. **Given** the owner publishes a run on the latest release tag, **When** the deploy finishes, **Then** a signed-out load shows that run id within 5 minutes (FR-040).

---

### User Story 7 - What changed in the draft since the last release (Priority: P3, R2) (J-6)

The owner asks: "What changed in the draft since the last release?" Optimal path: 2 steps.

**Why this priority**: it shows change control in practice; useful for the operator only.

**Independent Test**: build two case versions and diff them; open the draft view against the latest release tag.

**Acceptance Scenarios**:
1. **Given** two case versions, **When** diffed, **Then** the diff lists claims added, removed and text-changed, defeaters opened and closed, and the change in each coverage measure (FR-042).
2. **Given** the owner opens the draft view, **When** it loads, **Then** it renders that diff for main against the latest release tag (FR-043).

---

### User Story 8 - A guest tries an owner page (Priority: P3, R2) (J-7)

A guest asks: "Can I change the model?" Optimal path: 1 step.

**Why this priority**: it is the security boundary check of the owner area.

**Independent Test**: open `/owner` signed out; then call each owner endpoint with bad tokens.

**Acceptance Scenarios**:
1. **Given** a signed-out visitor, **When** they open an owner page, **Then** they are redirected to Papyrus sign-in with `next` set to that page; a `next` outside this origin is dropped (FR-041).
2. **Given** no token, an expired token, a bad signature, a wrong `iss`, a wrong `aud`, a `client_id` that is not the registered safety-argument client, or an `alg` other than ES256, **When** an owner endpoint is called, **Then** it returns 401 and changes nothing (FR-035). **And** when the JWKS cannot be fetched and no key is cached, **Then** it returns 503 `auth_unavailable` and accepts no token (FR-055).
3. **Given** a valid token whose subject is not the owner, **When** an owner endpoint is called, **Then** it returns 403 and changes nothing (FR-036).

---

### Persona needs (from the original user stories)
Interviewer: top claim and branches at a glance; undeveloped branches clearly flagged; the acceptance criterion as context; priors and likelihood visible; sensitivity to benchmark spread; cities kept as separate claims, not pooled; miles needed for the serious-injury claim; the defeater ledger with reasons; VRU risk-transfer evidence; a CAE view; a primary-source link for every number; the SPI branch with the leading SPI marked pending. Recruiter: a one-screen headline on a phone; a plain statement that the case is illustrative on public data. Owner: change parameters and re-run live; each run stored with its code version; publish a run; a draft diff against the release; a walkthrough of every node. Guest: the site works when the box is down. These are covered by stories 1 to 8 and by FR-007 to FR-011, FR-019, FR-032, FR-044.

### Edge Cases
- A city x outcome cell has no public count: the case shrinks to the existing cells by an ADR, not silently (research/06; all nine cells exist in Kusano et al. 2025).
- A claim's P(RR < 1) is within 2 x MCSE of the threshold: status is `unsupported`, labelled "too close to call at this run size" (FR-015).
- An unsupported claim fails the criterion and also has an open defeater: every cause is listed (FR-016). A claim unsupported only because of an open defeater gets no miles-needed value (FR-017).
- A branch has no identified defeaters: `0|0` with "no defeaters identified", defeater coverage `n/a` (FR-022, FR-026).
- Per-city human VRU share does not exist publicly: a `residual` defeater with its reason (FR-018).
- No published run: the site shows structure with no numbers and says so (UI states in `docs/ui/05-screens/matrix.csv`).
- `gsn2x` rejects `x-` keys: fallback is a stripped export for `gsn2x` only (ADR 0014).
- The Papyrus JWKS is unreachable and no key is cached: the API fails closed with 503 `auth_unavailable` (FR-055).
- No release tag exists yet: the R1 deploy refuses to publish; `GET /v1/draft` returns 404 `no_release_tag`; the draft screen shows the case with "No release yet, so there is nothing to compare against" (FR-056).
- Two runs with identical parameters, inputs and SHA: the second returns the first (FR-037). A run is already in progress: 409. A run is interrupted by a restart: marked `failed: interrupted`.
- A run is not on the latest release tag: it cannot be published (409).
- Reruns on a different host differ in bytes but agree within MCSE; the site says so (SC-002).
- An `x-std` id does not resolve in the catalogue: the build fails (FR-046).
- UL 4600 Ed. 3 numbering differs from the Ed. 1 draft numbering used first: rows carry the edition marker until the operator confirms (FR-051).
- The Standards view lists a standard with no clause addressed: it shows its rows as `gap`, not an empty page.

## Requirements *(mandatory)*

Seams and defaults. Every operational number below and in the success criteria (ranges, leeway, cache lifetime, body limit, run-time budgets, publish bound) is recorded with its reason in `docs/adr/0024-operational-limits.md` (accepted). Owner-editable parameters (FR-037): acceptance threshold default 0.95, allowed [0.80, 0.999]; sensitivity set of benchmark spreads default {0, 0.2, 0.4}, each in [0, 1.0], 1 to 5 values; prior sd of mu default 1, allowed [0.1, 5]; half-normal scale of tau default 0.5, allowed [0.05, 2]; seed an integer in [0, 2^31 - 1]. Model details are in `docs/model-spec.md` (operator-owned).

### Functional Requirements

#### Argument model and well-formedness
- **FR-001**: WHEN the case file violates the JSON Schema THE SYSTEM MUST exit non-zero and print the element id and the schema rule broken. (was AC-1)
- **FR-002**: WHEN a SupportedBy or InContextOf link joins element types that GSN v3 Table 1:2-2 disallows THE SYSTEM MUST exit non-zero and print the link. (was AC-2)
- **FR-003**: WHEN a claim or strategy has no support and is not marked undeveloped THE SYSTEM MUST exit non-zero and print its id. (was AC-3)
- **FR-004**: WHEN an evidence, context, assumption or justification element is linked from no claim or strategy THE SYSTEM MUST exit non-zero and print its id as an orphan. (was AC-4)
- **FR-005**: WHEN the argument contains a cycle or more than one root THE SYSTEM MUST exit non-zero and print the cycle or the roots. (was AC-5)
- **FR-006**: WHEN the shipped case is checked with gsn2x THE SYSTEM MUST report zero errors. (was AC-6)
- **FR-007**: The shipped case MUST have exactly one top claim supported, through one strategy, by four branch claims: architectural, behavioral, in-service operational, continuous monitoring. (was AC-7)
- **FR-008**: The shipped case MUST mark undeveloped every leaf under the architectural and behavioral branches, and no element in those branches MUST link to evidence. (was AC-8)
- **FR-009**: The shipped case MUST contain exactly nine rate-ratio claims, one per city (Phoenix, San Francisco, Los Angeles) x outcome level (any-injury, airbag deployment, serious injury or worse), and no pooled cross-city rate-ratio claim. (was AC-9)
- **FR-010**: The shipped case MUST keep the continuous monitoring branch undeveloped (its strategy marked undeveloped; operator, 2026-12-08). Its SPIs, a lagging SPI and a leading SPI (surrogate-conflict rate), MUST be Context elements on that branch. The lagging SPI states its threshold. The leading SPI's threshold is pending until the road digital twin supplies a cited baseline; it says so in its text and carries the note "pending: road-digital-twin" (operator, 2026-12-10). The lagging SPI's current value MUST be shown as a link to the collision-branch evidence, not as an evidenced claim. (was AC-10)
- **FR-011**: WHEN the snapshot is emitted THE SYSTEM MUST give every strategy a CAE block type from {decomposition, substitution, concretion, calculation, evidence incorporation}. (was AC-11)

#### Evidence, statistics and traceability
- **FR-012**: WHEN the snapshot is built THE SYSTEM MUST give every input value (fleet counts, miles, benchmark rates, VRU counts and shares) a `source` (citation, locator, URL) and every model output a `run_id`; WHEN one lacks it THE SYSTEM MUST exit non-zero naming its path. Structural counts computed from the case (m|n, coverage) need neither. (was AC-12)
- **FR-013**: WHEN the viewer's copy files (`web/copy/*.ts`, the only place UI text lives) are scanned THE SYSTEM MUST find no digit outside these allowed tokens: four-digit years matching `(19|20)\d{2}`, and the exact strings "GSN v3", "UL 4600", "ISO 21448", "ISO 34503", "ISO/TS 5083", "SCSC-141C", "2.0" (Assurance 2.0). Every other number, including standard names and clause numbers, is rendered from the snapshot. (was AC-13)
- **FR-014**: WHEN the model runs THE SYSTEM MUST emit, for each of the nine rate-ratio claims and each spread in the set, the posterior median of RR, the 95% equal-tailed credible interval, P(RR < 1) and P(RR > 1). (was AC-14)
- **FR-015**: Claim status MUST follow ADR 0009, precedence defeated > unsupported > supported:
  - MCSE of a probability estimate p (p = P(RR < 1) for `supported`, P(RR > 1) for `defeated`) is sqrt(p(1 - p) / ESS_I), where ESS_I is the effective sample size of the indicator draw (RR < 1, or RR > 1) from the sampler; it is computed per claim and per spread (`docs/model-spec.md`).
  - Rate-ratio claim (leaf): `supported` if P(RR < 1) - 2 x MCSE >= threshold at every spread in the set; `defeated` if P(RR > 1) - 2 x MCSE >= threshold at any spread; else `unsupported`, labelled "too close to call at this run size" when P is within 2 x MCSE of the threshold.
  - Any claim: an `open` defeater (any type) targeting the claim, its strategy, or evidence supporting it caps it at `unsupported`; `eliminated` and `residual` defeaters do not.
  - Undeveloped claim, undeveloped strategy, or a claim with an empty support set: `unsupported`.
  - Other leaf claim with evidence: `supported` if it links at least one evidence element and no open defeater caps it; else `unsupported`.
  - Strategies and evidence have no status of their own; a claim supported through a strategy takes the strategy's supporting claims as its supports.
  - Parent claim (all supports required): `defeated` if any supporting claim is defeated; else `unsupported` if any is unsupported; else `supported`.
- **FR-016**: WHEN claim statuses are computed THE SYSTEM MUST apply FR-015; for every `unsupported` rate-ratio claim it MUST list every cause: each spread at which the criterion fails, and the id of each open defeater that caps it. (was AC-17)
- **FR-017**: WHEN a rate-ratio claim is `unsupported` because its criterion fails THE SYSTEM MUST report exactly one of, in this order: (a) "not attainable at the current rate" if the observed fleet rate r = k/m >= the benchmark b; (b) "not attainable: benchmark uncertainty dominates" if Phi(-ln(r/b)/sigma) < threshold with sigma = ln(1 + the largest spread in the set); (c) otherwise the additional rider-only miles by the planning approximation of ADR 0013 (bisection on log of the extra miles to 1% relative tolerance, deterministic). When the largest spread in the set is 0, sigma = 0 and (b) does not apply, so only (a) or (c) can occur (`docs/model-spec.md`). A claim unsupported only because of an open defeater gets no miles-needed value. (was AC-18)
- **FR-018**: WHEN the SGO fixture is processed THE SYSTEM MUST de-duplicate by Same Incident ID (keeping the highest Report Version), and emit per city the fleet's VRU-involved crash share, plus the all-locations human-benchmark versus fleet VRU counts from Waymo's safety hub, with sources, in the snapshot's `vru` section (FR-062). No public per-city human VRU share exists, so that gap is a `residual` defeater with its reason (operator, 2026-12-08). This is evidence on the VRU risk-transfer defeater only; no pass/fail threshold applies to it. (was AC-19)
- **FR-019**: WHEN the repository is scanned THE SYSTEM MUST find no Waymo hub CSV, and the build MUST read fleet and benchmark figures only from the sourced input file. (was AC-20)
- **FR-020**: Every model run (from the build or the API) MUST get a `run_id` (ADR 0015): the first 12 hex digits of sha256 over the canonical JSON of the parameters (seed included) and the commit SHA of the ref. The commit SHA pins code, case and inputs together.

#### Confidence and coverage
- **FR-021**: WHEN the build runs THE SYSTEM MUST emit every defeater with type (rebutting, undermining, undercutting), target id, status (eliminated, open, residual) and a non-empty reason; WHEN a reason is empty, or a defeater's target id does not exist in the case, THE SYSTEM MUST exit non-zero. (was AC-21)
- **FR-022**: WHEN the build runs THE SYSTEM MUST emit, in the snapshot's `branches` section (keyed by branch claim id, not on claim objects), Baconian confidence as integers m (eliminated) and n (identified) and the list of open and residual defeater ids; WHEN n = 0 it MUST emit `0|0` with the warning "no defeaters identified". (was AC-22)
- **FR-023**: WHEN the snapshot is validated THE SYSTEM MUST contain no probability, score or confidence field on any non-leaf claim object (the schema forbids it); branch-level counts live only in `branches`. (was AC-23)
- **FR-024**: WHEN the build runs THE SYSTEM MUST emit argument coverage = leaf claims with at least one linked evidence element / all leaf claims (undeveloped leaves count in the denominator), independent of claim status. (was AC-24)
- **FR-025**: WHEN the build runs THE SYSTEM MUST emit ODD coverage as a matrix over the ISO 34503 dimensions in the sourced inputs (city, road type, time of day, weather, speed band), each cell `covered` (evidence names it) or `gap`. (was AC-25)
- **FR-026**: WHEN the build runs THE SYSTEM MUST emit defeater coverage per branch in `branches` = eliminated / identified, or `n/a` when none are identified. (was AC-26)
- **FR-027**: The shipped case MUST include these named defeaters with status and reason: D-benchmark-like-for-like (undercutting, on the in-service strategy; Koopman & Widen's "like-for-like baseline"), D-vru-risk-transfer (rebutting, on the in-service claim), D-negligent-driving (rebutting, on the behavioral branch claim). Their statuses are whatever `defeaters.yaml` records (argument content the operator owns); their effect on claims follows FR-016. (was AC-27)

#### Public viewer
- **FR-028**: WHEN a guest opens the home page at 375x667 and at 1280x800 THE SYSTEM MUST show within the first viewport: what the case is; the top claim's status framed as deliberate ("Top claim: not yet supported. 3 of 4 branches are deliberately undeveloped"); a results line counting the nine rate-ratio claims by status (for example "Developed branch: 6 of 9 claims supported, 3 unsupported, 0 defeated"); and the text "illustrative case on public data, not any company's safety case". (was AC-28)
- **FR-029**: WHEN a guest selects a claim THE SYSTEM MUST show its text, status, context items, assumptions, justifications, supporting elements, evidence with source links, and defeaters (each a separate assertion). (was AC-29)
- **FR-030**: WHEN a guest selects a rate-ratio claim THE SYSTEM MUST also show the fleet count, rider-only miles, benchmark rate with source, the posterior median, interval and P(RR < 1) per spread, and miles needed when unsupported. (was AC-30)
- **FR-031**: WHEN a guest opens the methodology page THE SYSTEM MUST show the model specification, priors, acceptance rule, spread set and source list, with each source linked to its primary URL. (was AC-31)
- **FR-032**: WHEN a guest opens the confidence page THE SYSTEM MUST show the defeater ledger, m|n per branch, the residual doubts and the miles needed per unsupported claim. (was AC-32)
- **FR-033**: WHEN a guest switches to the CAE view THE SYSTEM MUST render the same set of claim ids as the GSN view, show each strategy's block type, and keep the selected claim selected and in view (the element's box intersects the viewport). (was AC-33)
- **FR-034**: WHEN the guest site loads and is browsed through every journey THE SYSTEM MUST request only static assets from the site origin and no API URL. (was AC-34)

#### Owner control panel and auth (R2)
- **FR-035**: WHEN an owner endpoint receives no token, an expired token, a token with a bad signature, a wrong `iss`, a wrong `aud`, a token missing `sub` or `exp`, a `client_id` claim that is not the registered safety-argument client (ADR 0012, 0017), or an `alg` other than ES256 (including `none` and HS256) THE SYSTEM MUST return 401 and create no run and change no publication. Token times (`exp`, `nbf`) are checked with 60 s of clock leeway. Every auth failure returns the same 401 body `{"error":"unauthorized"}`, with no indication of which check failed and no stack trace. (was AC-36)
- **FR-036**: WHEN a request carries a valid Papyrus token whose subject is not the owner's id THE SYSTEM MUST return 403 and change nothing. (was AC-37)
- **FR-037**: WHEN the owner submits parameters outside the allowed ranges above, or breaking the rules below, THE SYSTEM MUST return 422 naming each bad field and start no run. Rules: `ref` is one of `release` or `main`; every number is finite (NaN and Infinity are rejected); `spreads` are unique and are sorted ascending before the run id is hashed; unknown fields are rejected; a `{run_id}` path value is 12 lowercase hex characters and a `{job_id}` is a UUID, else 422; WHEN all are inside, it MUST return 202 with a new run id, or 200 with the existing run id when an identical run (same parameters and commit SHA) already exists (ADR 0014, 0015). (was AC-38)
- **FR-038**: WHEN a run finishes THE SYSTEM MUST store its parameters, results, claim statuses, code version (git SHA) and timestamp, retrievable by run id. (was AC-39)
- **FR-039**: WHEN the owner opens a finished run THE SYSTEM MUST show each claim's status in that run next to its status in the published run, highlighting differences. (was AC-40)
- **FR-040**: WHEN the owner publishes a run THE SYSTEM MUST rebuild the public snapshot from the latest release tag plus that run (reusing its stored results) and deploy it, and a signed-out load MUST show that run's id within 5 minutes, measured from the creation of the publish job to a signed-out fetch that returns the new snapshot hash. (was AC-41)
- **FR-041**: WHEN a signed-out visitor opens any owner page THE SYSTEM MUST redirect to Papyrus sign-in with `next` set to that owner page; a `next` outside this site's origin MUST be dropped. (was AC-43)
- **FR-042**: WHEN the draft diff is computed between two case versions THE SYSTEM MUST list claims added, removed and text-changed, defeaters opened and closed, and the change in each coverage measure (one fixture pair per item). (was AC-44)
- **FR-043**: WHEN the owner opens the draft view THE SYSTEM MUST render that diff for main against the last release tag; WHEN no release tag exists THE SYSTEM MUST follow FR-056. (was AC-45)

#### Teaching
- **FR-044**: WHEN the case is built THE SYSTEM MUST check that `docs/walkthrough.md` has a section for every developed claim, strategy and defeater id, each as a `### <id>` heading followed by a `**Rationale:**` line and at least one `**Probe:**` line, and MUST render every number in it from snapshot references (no hand-typed figures). (was AC-47)

#### Standards traceability (new, ADR 0022)
- **FR-045**: Every claim, strategy, defeater and SPI MUST carry `x-std`, and any other element MAY: a list of references, each with `standard`, `clause`, `title`, `relation` (`addresses`, `partial` or `gap`) and `level` (`P`, `OP`, `TOC` or `SECONDARY`). Each carries at least one reference; context, assumption, justification and evidence elements may carry an empty list when no clause is relevant. Defeater references live in `defeaters.yaml`; SPIs are Context elements and carry theirs in `case.yaml`.
- **FR-046**: WHEN an `x-std` reference does not resolve in the standards catalogue, or has no level, THE SYSTEM MUST exit non-zero naming the element and the reference.
- **FR-047**: The Standards view MUST show one coverage matrix per standard in scope, generated from the case, listing each relevant clause with the elements that address it, those that address it in part, and the gaps. `data/standards.yaml` lists the relevant clauses of each standard, not only the cited ones, and a clause no element cites is shown as a `gap` row. Standards in scope (eleven matrices, one per standard): ANSI/UL 4600 Ed. 3; ISO 21448:2022; ISO/TS 5083:2025; ISO 26262-2:2018; ISO 34503:2023; ISO 34502:2022; SAE J3016_202104; IEEE 2846-2022; ISO/PAS 8800:2024; the GSN Community Standard v3; the UK Statement of Safety Principles (draft, June 2026).
- **FR-048**: Every matrix row MUST show its verification level as a text label. Rows marked `TOC` or `SECONDARY` that the operator has not checked by the R1 release MUST be labelled as such; a `SECONDARY` row MUST show its source.
- **FR-049**: The site MUST NOT use the words "conforms to", "compliant with", "complies with" or "certified". The Standards view MUST state that it is an illustrative trace, not a conformance assessment, and that conformance assessment is out of scope.
- **FR-050**: The site MUST show clause number and official title only. It MUST NOT reproduce clause text from a paywalled standard; a short paraphrase of at most 15 words is allowed, never a verbatim quotation. The Standards view MUST credit the GSN Community Standard (CC BY 4.0) and the UK Statement of Safety Principles consultation (OGL v3.0) and label the UK document as a draft; the licence names come from the catalogue in the snapshot (FR-013).
- **FR-051**: UL 4600 rows MUST show the marker "Ed. 3 numbering to be confirmed" until the operator's checklist `docs/i2p/j001-av-safety-case/checks/ul4600-ed3-verify.md` is filled and the catalogue is updated. The marker text comes from the catalogue `edition_note` in the snapshot, not from viewer copy (FR-013). This does not block R1. (Recorded default, 2026-12-08.)
- **FR-052**: The undeveloped architectural and behavioral branches MUST name STPA as the intended method, together with ISO 21448 clauses 6 to 9, in their undeveloped notes. A developed STPA slice is deferred to R3; its target branch will be chosen at R3 planning, and it is in neither R1 nor R2. (Recorded default, 2026-12-08.)
- **FR-053**: The snapshot MUST contain a `standards` section holding the catalogue, the per-element references and the computed per-standard matrices (see `contracts/snapshot.md`). ISO 21448 rows stay at `TOC` or `SECONDARY` until the operator checks them against their copy. ISO 26262-2 rows ship at `TOC` level, labelled as such, unless the operator verifies them before R1. (Recorded default, 2026-12-08.)

#### Release safety and deployment hardening (new, security and release checklists)
- **FR-054**: WHEN the site is built THE SYSTEM MUST send, on every guest and owner page, a Content-Security-Policy with: `default-src 'self'`; `script-src` listing the sha256 of every inline script, computed after the build into the Workers `_headers` file (ADR 0018); `connect-src 'self'`, plus the API origin and the Supabase origin on owner pages only (guest pages request no API, FR-034); `img-src 'self' data:`; `style-src 'self'` with hashes of inline styles, or `'unsafe-inline'` for styles only, recorded as a residual risk; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'none'`; `form-action 'self'`; it also sends `Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy` denying camera, microphone and geolocation; the lint rule `react/no-danger` is an error; a gate test MUST fail if any built page has an inline script without a matching hash. IF the hashes cannot fit the header limits, guest pages only MAY fall back to `'unsafe-inline'`, recorded as a residual risk in ADR 0018; owner pages MUST always keep the strict policy.
- **FR-055**: THE SYSTEM MUST cache the Papyrus JWKS for 10 minutes; key rotation takes effect when the cache expires. WHEN the JWKS cannot be fetched and no cached key can verify the token THE SYSTEM MUST fail closed with 503 `auth_unavailable`, create no run, change no publication, and never accept an unverified token.
- **FR-056**: THE SYSTEM MUST refuse to publish a site (the R1 deploy, `scripts/release.sh <tag>`) when no release tag exists, and MUST NOT deploy. WHEN no release tag exists THE SYSTEM MUST return 404 `no_release_tag` from `GET /v1/draft`, and the draft screen MUST show the case with the text "No release yet, so there is nothing to compare against".

- **FR-057**: WHEN the post-publish check finds that the live `snapshot.json` sha256 differs from the recorded hash (R1: the `/snapshot.sha256` deployed beside the snapshot and the line in `deploy/releases.log`; R2: the `publications` row) THE SYSTEM MUST run `wrangler rollback` to the previous version, mark the publish job `failed` with reason `rollback`, and log the run id and commit SHA. This applies to `scripts/release.sh` (R1) and to the owner publish (R2); the rollback job is produced by this post-check and is not a user action.
- **FR-058**: Only the owner cuts a release tag: `git tag vX.Y.Z` on `main`, after the full gate is green on that commit. THE SYSTEM MUST refuse to deploy from a release tag whose commit has no passing full-gate result, and MUST say so. The gate result is read from the GitHub Actions check-runs of the tag commit (`gh api repos/{owner}/{repo}/commits/{sha}/check-runs`); the deploy proceeds only when every check-run succeeded.
- **FR-059**: WHEN a model run's diagnostics (R-hat, ESS, divergences; thresholds in `docs/model-spec.md`) fail after one automatic retry THE SYSTEM MUST end it as `failed: diagnostics`. Claim statuses MUST never be derived from a failed run, a failed run MUST NOT be published, and guests keep the last published run.
- **FR-060**: WHEN an owner POST endpoint receives a body whose content type is not `application/json` THE SYSTEM MUST return 415, and WHEN the body exceeds 16 KB it MUST return 413; in both cases it creates no run and changes no publication.
- **FR-061**: WHEN the sign-in callback receives an OAuth `state` that does not match the one it stored, a PKCE verifier that fails the code exchange (supabase-js), or an IdP `error` parameter THE SYSTEM MUST reject the sign-in with a "sign in again" message, store no token, and send the visitor nowhere else.

- **FR-062**: The snapshot MUST contain `meta.params` (`ref`, `threshold`, `spreads`, `mu_sd`, `tau_scale`, `seed`) and a `vru` section holding, per city, the fleet's VRU-involved crash share from the SGO fixture and the all-locations hub counts, each with its source. The acceptance criterion text MUST be rendered from `meta.params`, never from case text.
- **FR-063**: The R1 publish MUST be `scripts/release.sh <tag>` on the box: it exports the tag into a temporary directory, runs `safetycase run` there so `commit_sha` is the tag's commit, then assembles, builds, deploys and verifies. The committed baseline results are for development and CI only and MUST NOT be published. WHEN the snapshot fails schema validation THE SYSTEM MUST exit non-zero before deploying; a published snapshot later found wrong is replaced by a new release or by `safetycase site rollback`.

### Key Entities
- **Case** (`case.yaml`): GSN v3 elements (claim = goal, strategy, evidence = solution, context, assumption, justification) with `x-` keys including `x-std`.
- **Defeater** (`defeaters.yaml`): id, type, target, status, reason, optional evidence ids, `x-std`.
- **Inputs** (`inputs.yaml`): per city miles, per city x outcome counts and benchmarks, ODD lists, default parameters; each value `{value, source}`.
- **Run**: one execution of the model, id by content hash, pinned to a ref; produces results and claim statuses.
- **Release / Published run**: a git tag of the case; the run guests see.
- **Snapshot**: one JSON document, the contract between tooling, API and viewer.
- **Standards catalogue**: standard, clause, official title, source URL, level; keyed by id.
- **Branch**: a branch claim with m|n, residual doubts, defeater coverage.
- **Owner**: the one Papyrus account id (`OWNER_SUB`).

### Out of Scope
The non-goals (a) to (g) in `docs/i2p/j001-av-safety-case/decision.md`: no general case editor; no company's case and no logos; no evidence for the architectural or behavioral branches; no road-digital-twin integration; no SACM export and no GSN modules; no BBN or Dempster-Shafer numbers; no paid data and no reproduced paywalled standard text. Also out: a conformance assessment (UL 4600 clause 17).

### Alternatives Considered
- Scope: a full case with every branch developed (not feasible with honest evidence), or a single sub-argument (loses the shape of a case). ADR 0002.
- System: a Nuro-like delivery vehicle (no public data), or a synthetic fleet (defeats the purpose). ADR 0001.
- Evidence: the Waymo hub CSVs (licence unstated), or road-digital-twin output (not built yet). ADR 0006; the benchmark source is Kusano 2025 per ADR 0023.
- Notation: free-form YAML (cannot be checked against the standard). ADR 0003.
- Confidence: BBN, Dempster-Shafer, a single score. ADR 0004.
- Criterion: frequentist bound only, an RR margin, or pooled cities. ADR 0005 (benchmark source superseded by ADR 0023).
- Status: two-valued status. ADR 0009.
- Auth: Cloudflare Access on a draft route, or gating the whole site. ADR 0007.
- Compute: a precomputed grid, or computing in the browser. ADR 0008.
- Miles needed: re-running the sampler inside a search. ADR 0013.
- Run identity: database sequence ids (no reproducibility guarantee). ADR 0014, ADR 0015.
- Standards: a prose mapping on the methodology page (drifts, gaps not computed); claiming alignment without clause numbers (unverifiable). ADR 0022.

## Success Criteria *(mandatory)*

### Measurable Outcomes
- **SC-001**: WHEN the model is fit to synthetic data simulated from known rate ratios (one fixed set per claim, exposure 100x the real miles; truths in `docs/model-spec.md`, default seed), 95% credible intervals contain the true RR for at least 8 of 9 claims, and posterior medians are within 15% of the true RR for at least 8 of 9. (was AC-15)
- **SC-002**: WHEN the model runs twice with the same parameters, seed, lockfile and host, results are byte-identical. (was AC-16)
- **SC-003**: Every public page has zero serious or critical axe violations at 375x667 and 1280x800; a keyboard user tabs, in order, through the view switch, every claim node in the tree, and every link and control in the detail panel, each with a visible focus indicator. WCAG 2.2 AA. (was AC-35)
- **SC-004**: WHEN the API is stopped, the public site keeps serving and its snapshot hash equals the last published one. (was AC-42)
- **SC-005** (R1, from ticket 0): Gitleaks reports zero findings on the repository and the client bundle, and the bundle contains no API secret or service key. (was AC-46)
- **SC-006**: FR-012 holds for 100% of the snapshot's input values and model outputs; structural counts are computed from the case.
- **SC-007**: Stage-11 interviewer judge (fresh agent, held-out list of 15 probe questions, site plus walkthrough only): at least 13 of 15 answered correctly. (V-1)
- **SC-008**: Stage-11 recruiter judge at 375x667, timed: states what the site is and its conclusion within 30 s. (V-2)
- **SC-009**: Operator mock interview, 30 minutes, run by Claude with the probe list: the operator passes when the holdout judge scores each probe at least 4 of 5. (V-3)
- **SC-010**: Lab budgets on public pages (Lighthouse mobile preset, median of 3 runs per page): LCP <= 2.0 s, TBT <= 200 ms, CLS <= 0.1. Field p75 is read from Cloudflare Web Analytics after launch, not gated.
- **SC-011**: On the box, a run with the default parameters (3 spreads) finishes in <= 180 s (operator, 2026-12-10; was 120 s) and a run with 5 spreads in <= 300 s; the worker kills any run at 600 s (ADR 0024).
- **SC-012**: Guest pages set no cookies and store nothing (FR-034; e2e asserts no Set-Cookie); the only personal datum kept anywhere is the owner's account id.
- **SC-013**: The site works on the latest Chrome, Safari (including iOS) and Firefox, from 320 to 1440 px with no horizontal page scroll (WCAG 2.2 reflow); locale en only. Layout screenshots and e2e journeys run at 375 and 1280.
- **SC-014**: The owner API and auth meet OWASP ASVS 5.0 Level 1 in chapters V2 (authentication), V4 (access control) and V5 (validation). Guest pages are static and carry no server-side input; they are covered by SC-005, SC-012 and FR-054.
- **SC-015**: Every row on the Standards view has a verification level; the site and snapshot contain no "conforms to" or "compliant with"; the view's rows equal the `x-std` data in the case (no drift).
- **SC-016**: Each journey completes within its optimal step count in e2e: J-1 in 6, J-2 in 2, J-3 in 4, J-4 in 2, J-8 in 2 (R1); J-5 in 6, J-6 in 2, J-7 in 1 (R2).

### Non-functional notes
- Availability: the public site is static on Cloudflare, independent of the box; the owner API is best effort (SC-004).
- Gates: Lighthouse CI step and run-time test in the full gate; axe in e2e; manual keyboard and screen-reader pass in stage 11.

## Assumptions
- Public data only; the fleet figures stand in for a hypothetical fleet (ADR 0001). Benchmark default (ADR 0023): Kusano et al. 2025 Table 4, dynamic-adjusted; Scanlon et al. 2024 static is the sensitivity input (operator, 2026-12-08).
- One owner, one Papyrus account. No roles table.
- Statements about paywalled standards (ISO 21448, ISO/TS 5083) are `TOC` or `SECONDARY` until the operator checks them (`OP`). UL 4600 wording is checked against the free Digital View before release.
- The walkthrough doc is part of the product, for the owner persona (FR-044).
- Operator gates known: Papyrus OAuth client registration and ES256 signing keys (R2); DNS for the subdomain; line-by-line review of the claims text and stats code (stage 11).
- The build runs the model only on the box; the Mac and CI use `assemble` with the committed baseline results (ADR 0015); the baseline is for development and CI only and is never published.
- Spec review history: round 1 failed (19 findings), round 2 failed (10), round 3 failed (7); all addressed 2026-12-08. Further review folds into the stage 05 challenge under a 2-round budget.
