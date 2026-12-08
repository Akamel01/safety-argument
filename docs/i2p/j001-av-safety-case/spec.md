# Spec: AV safety case (structured safety argument)

Decision: [decision.md](decision.md) · Tracker parent: (linked once published) · Terms: [CONTEXT.md](../../../CONTEXT.md) · ADRs: [docs/adr](../../adr/)

## Terms
Domain terms are defined in [CONTEXT.md](../../../CONTEXT.md): claim, strategy, evidence, defeater and its statuses (`eliminated`, `open`, `residual`; "closed" means eliminated or residual), Baconian m|n, RR (fleet rate ÷ benchmark rate), benchmark spread (σ = ln(1 + spread)), μ and τ (the mean and spread across cities of the log rate ratio, ADR 0005), ODD, SPI, VRU (pedestrian, cyclist or motorcyclist), SGO (NHTSA Standing General Order crash reports), rider-only miles (written M, to avoid a clash with m in m|n). Project terms: the **operator** is the person building this project, who is also the **owner** persona. **The box** is the operator's self-hosted Linux server, which also hosts the production of another project, Librarian (`sme_*` services). **Papyrus** is the operator's shared account service at papyrus-ai.net (Supabase Auth), and **papyrus-home** is its site's repo.

## Destination
A guest opens the public site on desktop or phone and can follow an illustrative GSN safety case for a robotaxi fleet. They see the top claim and its four branches, and can drill into the developed collision-rate branch. For each city × outcome claim they can see its acceptance criterion, its evidence and sources, the model and calculations behind it, and its defeaters and coverage. They can also view the same argument as CAE. The owner signs in with the Papyrus account, changes model parameters, starts a run, sees how the claim statuses change, publishes a run, and views the draft case against the last release. Every number on the site traces to a cited source or to a reproducible run.

## Problem Statement
AV safety employers ask for hands-on safety-case experience (GSN/CAE, UL 4600, SOTIF). The operator's real expertise is quantitative safety statistics, but there is no artifact showing that expertise inside a structured safety argument. Interviewers need something they can probe in depth. Recruiters need a headline they can read in seconds.

## Solution
A machine-readable safety case (YAML, GSN v3) and a build that validates it and computes its evidence. The build runs a hierarchical Bayesian model that compares fleet crash rates with human benchmarks, using cited public numbers. It then derives claim statuses, the defeater ledger and three coverage measures, and writes one snapshot. A public viewer renders the snapshot. An owner-only control panel, backed by a small API on the box, re-runs the model with new parameters and publishes runs.

## Journeys
| ID | Persona | Goal | Optimal steps | Observable success |
|---|---|---|---|---|
| J-1 | AV safety interviewer (guest, desktop) | "Show me how you argue the fleet's collision risk is acceptably low, and where the argument is weak." | 6 | Reaches a city × outcome claim, its criterion, evidence, posterior and sources, plus the residual-doubt list for that branch, with no dead end. |
| J-2 | Recruiter (guest, phone) | "What is this and is it credible?" | 2 | At 375 px, the headline (what the case is, what it concludes, that it uses public cited data) is readable on the first screen. |
| J-3 | AV safety interviewer (guest, desktop) | "How confident are you, and what would change your mind?" | 4 | Finds the defeater ledger with m\|n per branch, the residual doubts, and the miles needed for the serious-injury claim. |
| J-4 | AV safety interviewer (guest) | "Show me the same argument in CAE." | 2 | The CAE view renders the same claims, with block types on the strategies. |
| J-5 | Owner (signed in, desktop) | "Raise the acceptance threshold to 0.99, re-run, and publish if the claims still hold." | 6 | A new run appears with changed results and claim statuses; after publishing, guests see it. |
| J-6 | Owner (signed in) | "What changed in the draft since the last release?" | 2 | The diff lists claims added or changed, defeaters opened or closed, and the coverage change. |
| J-7 | Guest who tries an owner page | "Can I change the model?" | 1 | Redirected to Papyrus sign-in; nothing changes. |

## Acceptance criteria
Seams: **S1** = build command (case + inputs in, snapshot out). **S2** = API HTTP boundary. **S3** = browser e2e on the built site at 1280×800 and 375×667. Stage-11 judges and validation (V-n) check what no automated seam can.

Defaults and allowed ranges (owner-editable, AC-38): acceptance threshold default 0.95, allowed [0.80, 0.999]; sensitivity set of benchmark spreads default {0, 0.2, 0.4}, each in [0, 1.0], 1 to 5 values; prior sd of μ default 1, allowed [0.1, 5]; half-normal scale of τ default 0.5, allowed [0.05, 2]; seed: integer.

Run id: every model run (from the build or the API) gets `run_id` = sha256 of (parameters, inputs file, git SHA), first 12 hex digits.

Release and publication: a **release** is a git tag of the case (structure, text, defeaters). A **published run** is a set of model results. Guests see the latest release rendered with the published run. Publishing a run rebuilds the public snapshot from the latest release tag plus that run. The draft is main compared with the latest release tag.

Claim status rule (ADR 0009), precedence defeated > unsupported > supported:
- Rate-ratio claim (leaf): `supported` if P(RR < 1) − 2·MCSE ≥ threshold at every spread in the set; `defeated` if P(RR > 1) − 2·MCSE ≥ threshold at any spread; else `unsupported`, labelled "too close to call at this run size" when P is within 2·MCSE of the threshold (ADR 0009 amendment, `docs/model-spec.md`).
- Any claim: an `open` defeater (any type) targeting the claim, its strategy, or evidence supporting it caps it at `unsupported`; `eliminated` and `residual` defeaters do not.
- Undeveloped claim, undeveloped strategy, or a claim with an empty support set: `unsupported`.
- Other leaf claim with evidence (for example the lagging SPI claim): `supported` if it links at least one evidence element and no open defeater caps it; else `unsupported`.
- Strategies and evidence have no status of their own; a claim supported through a strategy takes the strategy's supporting claims as its supports.
- Parent claim (all supports are required): `defeated` if any supporting claim is defeated; else `unsupported` if any is unsupported; else `supported`.

### Argument model and well-formedness
| ID | Criterion | Journey | Verified by |
|---|---|---|---|
| AC-1 | WHEN the case file violates the JSON Schema THE SYSTEM SHALL exit non-zero and print the element id and the schema rule broken. | J-1 | unit (S1) |
| AC-2 | WHEN a SupportedBy or InContextOf link joins element types that GSN v3 Table 1:2-2 disallows THE SYSTEM SHALL exit non-zero and print the link. | J-1 | unit (S1) |
| AC-3 | WHEN a claim or strategy has no support and is not marked undeveloped THE SYSTEM SHALL exit non-zero and print its id. | J-1 | unit (S1) |
| AC-4 | WHEN an evidence, context, assumption or justification element is linked from no claim or strategy THE SYSTEM SHALL exit non-zero and print its id as an orphan. | J-1 | unit (S1) |
| AC-5 | WHEN the argument contains a cycle or more than one root THE SYSTEM SHALL exit non-zero and print the cycle or the roots. | J-1 | unit (S1) |
| AC-6 | WHEN the shipped case is checked with gsn2x THE SYSTEM SHALL report zero errors. | J-1 | integration (S1) |
| AC-7 | WHEN the shipped case is built THE SYSTEM SHALL have exactly one top claim supported (through one strategy) by four branch claims: architectural, behavioral, in-service operational, continuous monitoring. | J-1 | unit (S1) |
| AC-8 | WHEN the shipped case is built THE SYSTEM SHALL mark undeveloped every leaf under the architectural and behavioral branches, and no element in those branches SHALL link to evidence. | J-1 | unit (S1) |
| AC-9 | WHEN the shipped case is built THE SYSTEM SHALL contain exactly nine rate-ratio claims, one per city (Phoenix, San Francisco, Los Angeles) × outcome level (any-injury, airbag deployment, serious injury or worse), and no pooled cross-city rate-ratio claim. | J-1 | unit (S1) |
| AC-10 | WHEN the shipped case is built THE SYSTEM SHALL contain under the monitoring branch at least one lagging SPI claim with evidence and one leading SPI claim (surrogate-conflict rate) marked undeveloped with the note "pending: road-digital-twin". | J-1 | unit (S1) |
| AC-11 | WHEN the snapshot is emitted THE SYSTEM SHALL give every strategy a CAE block type from {decomposition, substitution, concretion, calculation, evidence incorporation}. | J-4 | unit (S1) |

### Evidence, statistics and traceability
| ID | Criterion | Journey | Verified by |
|---|---|---|---|
| AC-12 | WHEN the snapshot is built THE SYSTEM SHALL give every input value (fleet counts, miles, benchmark rates, VRU counts and shares) a `source` (citation, locator, URL) and every model output a `run_id`; WHEN an input value or model output lacks one THE SYSTEM SHALL exit non-zero naming its path. Structural counts computed from the case (m\|n, coverage) need neither. | J-1 | unit (S1) |
| AC-13 | WHEN the viewer's copy files (`web/copy/*.ts`, the only place UI text lives) are scanned THE SYSTEM SHALL find no digit outside these allowed tokens: four-digit years matching `(19\|20)\d{2}`, and the exact strings "GSN v3", "UL 4600", "ISO 21448", "ISO 34503", "ISO/TS 5083", "SCSC-141C", "2.0" (Assurance 2.0); every other number is rendered from the snapshot. | J-1 | unit (S3 build) |
| AC-14 | WHEN the model runs THE SYSTEM SHALL emit, for each of the nine rate-ratio claims and each spread in the set, the posterior median of RR, the 95% equal-tailed credible interval, P(RR < 1) and P(RR > 1). | J-1 | unit (S1) |
| AC-15 | WHEN the model is fit to synthetic data simulated from known rate ratios (one fixed set per claim, exposure 100× the real miles; truths in `docs/model-spec.md`, default seed) THE SYSTEM SHALL produce 95% credible intervals that contain the true RR for at least 8 of 9 claims and posterior medians within 15% of the true RR for at least 8 of 9 (parameter recovery). | J-1 | unit (S1) |
| AC-16 | WHEN the model runs twice with the same parameters and seed THE SYSTEM SHALL emit byte-identical results. | J-5 | unit (S1) |
| AC-17 | WHEN claim statuses are computed THE SYSTEM SHALL apply the claim status rule above; for every `unsupported` rate-ratio claim it SHALL list every cause: each spread at which the criterion fails, and the id of each open defeater that caps it. | J-1 | unit (S1), one fixture per rule line |
| AC-18 | WHEN a rate-ratio claim is `unsupported` because its criterion fails THE SYSTEM SHALL report exactly one of, in this order: (a) "not attainable at the current rate" if the observed fleet rate r̂ = k/m ≥ the benchmark b; (b) "not attainable: benchmark uncertainty dominates" if Φ(−ln(r̂/b)/σ) < threshold with σ = ln(1 + the largest spread in the set); (c) otherwise the additional rider-only miles Δm by the planning approximation of ADR 0013 (bisection on log Δm to 1% relative tolerance, deterministic). A claim unsupported only because of an open defeater gets no miles-needed value. | J-3 | unit (S1) |
| AC-19 | WHEN the SGO fixture is processed THE SYSTEM SHALL de-duplicate by Same Incident ID (keeping the highest Report Version), and emit per city the fleet's VRU-involved crash share, plus the all-locations human-benchmark versus fleet VRU counts from Waymo's safety hub, with sources. No public per-city human VRU share exists, so that gap is a `residual` defeater with its reason (operator, 2026-12-08). This is evidence on the VRU risk-transfer defeater only; the build applies no pass/fail threshold to it. | J-3 | unit (S1) |
| AC-20 | WHEN the repository is scanned THE SYSTEM SHALL find no Waymo hub CSV, and the build SHALL read fleet and benchmark figures only from the sourced input file. | J-1 | unit (S1) |

### Confidence and coverage
| ID | Criterion | Journey | Verified by |
|---|---|---|---|
| AC-21 | WHEN the build runs THE SYSTEM SHALL emit every defeater with type (rebutting, undermining, undercutting), target id, status (eliminated, open, residual) and a non-empty reason; WHEN a reason is empty THE SYSTEM SHALL exit non-zero. | J-3 | unit (S1) |
| AC-22 | WHEN the build runs THE SYSTEM SHALL emit, in the snapshot's `branches` section (keyed by branch claim id, not on claim objects), Baconian confidence as integers m (eliminated) and n (identified) and the list of open and residual defeater ids; WHEN n = 0 it SHALL emit `0\|0` with the warning "no defeaters identified". | J-3 | unit (S1) |
| AC-23 | WHEN the snapshot is validated THE SYSTEM SHALL contain no probability, score or confidence field on any non-leaf claim object (the schema forbids it); branch-level counts live only in `branches`. | J-3 | unit (S1) |
| AC-24 | WHEN the build runs THE SYSTEM SHALL emit argument coverage = leaf claims with at least one linked evidence element ÷ all leaf claims (undeveloped leaves count in the denominator), independent of claim status. | J-1 | unit (S1) |
| AC-25 | WHEN the build runs THE SYSTEM SHALL emit ODD coverage as a matrix over the ISO 34503 dimensions in the sourced inputs (city, road type, time of day, weather, speed band), each cell `covered` (evidence names it) or `gap`. | J-1 | unit (S1) |
| AC-26 | WHEN the build runs THE SYSTEM SHALL emit defeater coverage per branch in `branches` = eliminated ÷ identified, or `n/a` when none are identified. | J-3 | unit (S1) |
| AC-27 | WHEN the shipped case is built THE SYSTEM SHALL include these named defeaters with status and reason: D-benchmark-like-for-like (undercutting, on the in-service strategy; Koopman & Widen's "like-for-like baseline"), D-vru-risk-transfer (rebutting, on the in-service claim), D-negligent-driving (rebutting, on the behavioral branch claim). Their statuses are whatever `case.yaml` records (argument content the operator owns); their effect on claims follows AC-17. | J-3 | unit (S1) |

### Public viewer
| ID | Criterion | Journey | Verified by |
|---|---|---|---|
| AC-28 | WHEN a guest opens the home page at 375×667 and at 1280×800 THE SYSTEM SHALL show within the first viewport: what the case is; the top claim's status, framed as deliberate ("Top claim: not yet supported. 3 of 4 branches are deliberately undeveloped"); a results line counting the nine rate-ratio claims by status (for example "Developed branch: 6 of 9 claims supported, 3 unsupported, 0 defeated"); and the text "illustrative case on public data, not any company's safety case". | J-2 | e2e (S3) |
| AC-29 | WHEN a guest selects a claim THE SYSTEM SHALL show: its text, status, context items, assumptions, justifications, supporting elements, evidence with source links, and defeaters (each a separate assertion). | J-1 | e2e (S3) |
| AC-30 | WHEN a guest selects a rate-ratio claim THE SYSTEM SHALL also show the fleet count, rider-only miles, benchmark rate with source, the posterior median, interval and P(RR < 1) per spread, and miles needed when unsupported. | J-1 | e2e (S3) |
| AC-31 | WHEN a guest opens the methodology page THE SYSTEM SHALL show the model specification, priors, acceptance rule, spread set and source list, with each source linked to its primary URL. | J-1 | e2e (S3) |
| AC-32 | WHEN a guest opens the confidence page THE SYSTEM SHALL show the defeater ledger, m\|n per branch, the residual doubts and the miles needed per unsupported claim. | J-3 | e2e (S3) |
| AC-33 | WHEN a guest switches to the CAE view THE SYSTEM SHALL render the same set of claim ids as the GSN view, show each strategy's block type, and keep the selected claim selected and in view. | J-4 | e2e (S3) |
| AC-34 | WHEN the guest site loads and is browsed through every journey THE SYSTEM SHALL request only static assets from the site origin and no API URL. | J-1 | e2e (S3): network log |
| AC-35 | WHEN a guest tabs through the page THE SYSTEM SHALL focus, in order, the view switch, every claim node in the tree, and every link and control in the detail panel, each with a visible focus indicator; axe SHALL report zero serious or critical violations. | J-1 | e2e (S3) |

### Owner control panel and auth
| ID | Criterion | Journey | Verified by |
|---|---|---|---|
| AC-36 | WHEN an owner endpoint receives no token, an expired token, a token with a bad signature, a wrong `iss`, a wrong `aud`, or an `alg` other than ES256 (including `none` and HS256) THE SYSTEM SHALL return 401 and create no run and change no publication. | J-7 | integration (S2) |
| AC-37 | WHEN a request carries a valid Papyrus token whose subject is not the owner's id THE SYSTEM SHALL return 403 and change nothing. | J-7 | integration (S2) |
| AC-38 | WHEN the owner submits parameters outside the allowed ranges above THE SYSTEM SHALL return 422 naming each bad field and start no run; WHEN all are inside, it SHALL return 202 with a new run id, or 200 with the existing run id when an identical run (same parameters, inputs and git SHA) already exists (ADR 0014). | J-5 | integration (S2) |
| AC-39 | WHEN a run finishes THE SYSTEM SHALL store its parameters, results, claim statuses, code version (git SHA) and timestamp, retrievable by run id. | J-5 | integration (S2) |
| AC-40 | WHEN the owner opens a finished run THE SYSTEM SHALL show each claim's status in that run next to its status in the published run, highlighting differences. | J-5 | e2e (S3) |
| AC-41 | WHEN the owner publishes a run THE SYSTEM SHALL rebuild the public snapshot from the latest release tag plus that run and deploy it, and a signed-out load SHALL show that run's id within 5 minutes. | J-5 | integration (S2) with a stub deploy command; e2e (S3) on preview with the stub; the 5-minute bound on the live site is checked at release (stage 12) |
| AC-42 | WHEN the API is stopped THE SYSTEM SHALL keep serving the public site, whose snapshot hash equals the last published one. | J-1 | e2e (S3) |
| AC-43 | WHEN a signed-out visitor opens any owner page THE SYSTEM SHALL redirect to Papyrus sign-in with `next` set to that owner page; a `next` outside this site's origin SHALL be dropped. | J-7 | e2e (S3) |
| AC-44 | WHEN the draft diff is computed between two case versions THE SYSTEM SHALL list claims added, removed and text-changed, defeaters opened and closed, and the change in each coverage measure (one fixture pair per item). | J-6 | unit (S1) |
| AC-45 | WHEN the owner opens the draft view THE SYSTEM SHALL render that diff for main against the last release tag. | J-6 | e2e (S3) |
| AC-46 | WHEN the client bundle is scanned THE SYSTEM SHALL have gitleaks report zero findings, and the bundle SHALL contain no API secret or service key. | J-7 | gate |

### Teaching
| ID | Criterion | Journey | Verified by |
|---|---|---|---|
| AC-47 | WHEN the case is built THE SYSTEM SHALL check that `docs/walkthrough.md` has a section for every developed claim, strategy and defeater id, each as a `### <id>` heading followed by a `**Rationale:**` line and at least one `**Probe:**` line, and SHALL render every number in it from snapshot references (no hand-typed figures). | J-1 | unit (S1) |

### Validation in stage 11 (not automated)
| ID | Check | Bar |
|---|---|---|
| V-1 | Interviewer judge (fresh agent, held-out list of 15 probe questions, site plus walkthrough only) | ≥ 13 of 15 answered correctly from the material |
| V-2 | Recruiter judge at 375×667, timed | states what the site is and its conclusion within 30 s |
| V-3 | Operator mock interview, 30 minutes, run by Claude with the probe list | operator passes, self-assessed and judged |

## Non-functional targets
| Area | Target | Gate |
|---|---|---|
| Performance | Public pages, lab (Lighthouse mobile preset, median of 3 runs per page): LCP ≤ 2.0 s, TBT ≤ 200 ms (lab proxy for INP), CLS ≤ 0.1. Field p75 values are read from Cloudflare Web Analytics after launch (stage 13), not gated. Model run ≤ 120 s on the box. | G44: Lighthouse CI step in the full gate; run time asserted in an S2 integration test |
| Accessibility | WCAG 2.2 AA | U8: axe (zero serious/critical) at 375×667 and 1280×800 in e2e; manual keyboard and screen-reader pass in stage 11 |
| Security | OWASP ASVS L2 for the owner API and auth; L1 for the public site | G28, G43 |
| Privacy | Nothing stored beyond the owner's account id; guest pages set no cookies | G07: e2e asserts no Set-Cookie on guest pages |
| Availability | Public site is static on Cloudflare, independent of the box; owner API best effort | AC-42 |
| Browsers and devices | Latest Chrome, Safari (incl. iOS), Firefox; 375 to 1440 px | U8: Playwright chromium, webkit and firefox projects |
| Locales | en only | n/a |

## Test seams
Three seams, agreed with the operator on 2026-12-08:
- **S1, the build command (primary).** The case YAML and sourced inputs go in; one snapshot JSON comes out. It covers well-formedness, statistics, statuses, the ledger, coverage, traceability and the diff.
- **S2, the API HTTP boundary.** It covers auth, parameter validation, runs and publishing.
- **S3, browser e2e on the built site.** It covers the journeys at 1280 and 375 px, plus accessibility.

## User stories
1. As an interviewer, I want the top claim and its branches at a glance, so that I can judge whether the candidate understands the shape of a safety case.
2. As an interviewer, I want undeveloped branches clearly flagged, so that I can test whether the candidate is honest about gaps.
3. As an interviewer, I want each rate-ratio claim's acceptance criterion stated as context, so that I can challenge the threshold.
4. As an interviewer, I want the model's priors and likelihood visible, so that I can probe the statistics.
5. As an interviewer, I want the sensitivity to the benchmark spread, so that I can ask how good the human benchmark is.
6. As an interviewer, I want cities kept as separate claims rather than pooled, so that I can discuss ODD subsets and Simpson's paradox.
7. As an interviewer, I want the miles needed for the serious-injury claim, so that I can discuss statistical power and the RAND argument.
8. As an interviewer, I want the defeater ledger with reasons, so that I can see how doubts are handled.
9. As an interviewer, I want the VRU risk-transfer evidence, so that I can ask about how harm is distributed, not only its total.
10. As an interviewer, I want a CAE view, so that I can check the candidate knows both notations.
11. As an interviewer, I want primary-source links for every number, so that I can verify them.
12. As an interviewer, I want the SPI branch, with its leading SPI marked as pending, so that I can discuss UL 4600 clause 16.
13. As a recruiter, I want a one-screen headline on my phone, so that I can decide in 30 seconds.
14. As a recruiter, I want a plain statement that the case is illustrative and uses public data, so that I can trust its claims.
15. As the owner, I want to change parameters and re-run the model, so that I can show the effect of assumptions live in an interview.
16. As the owner, I want each run stored with its code version, so that results are reproducible.
17. As the owner, I want to publish a run, so that guests see the version I stand behind.
18. As the owner, I want a draft diff against the release, so that I practise safety-case change control.
19. As the owner, I want a walkthrough of every node, so that I can explain the case line by line.
20. As a guest, I want the site to work when the box is down, so that the portfolio link never breaks.

## Implementation decisions
- One case source file: GSN v3 in gsn2x-compatible YAML (ADR 0003).
- One sourced-inputs file with fleet counts and miles, benchmarks and spreads, each with its citation (ADR 0006). An SGO fixture and an extraction step sit alongside it.
- One build command emits one snapshot. The viewer and the API both consume the snapshot's shape: it is the contract.
- The model module implements ADR 0005 and is the only place the statistics live. The operator reviews it line by line.
- Claim-status propagation and coverage follow ADR 0004 and the definitions in CONTEXT.md.
- The API (ADR 0008) has owner-only endpoints to run, list runs and publish. It uses Papyrus account tokens (ADR 0007) and stores runs in SQLite.
- The viewer's public pages read the published snapshot; its owner pages use the API.
- Stack and hosting details are in plan.md (stage 04).

## Testing decisions
- Test external behaviour at the three seams only. No tests of private helpers.
- Statistics tests use fixed seeds and a parameter-recovery test on synthetic data (AC-15).
- Each well-formedness rule gets one malformed-case fixture (AC-1 to AC-5).
- Auth tests mint their own ES256 keys and serve a test JWKS (ADR 0012). They never use live Supabase. papyrus-home's stand-in is not used, because it issues unsigned tokens.
- Prior art: none in this repo. road-digital-twin uses pytest with the FastAPI test client.

## Alternatives considered
- Scope: a full case with every branch developed (not feasible with honest evidence), or a single sub-argument (loses the shape of a case). ADR 0002.
- System: a Nuro-like delivery vehicle (no public data), or a synthetic fleet (defeats the purpose). ADR 0001.
- Evidence: the Waymo hub CSVs (licence unstated), or road-digital-twin output (not built yet). ADR 0006.
- Notation: free-form YAML (cannot be checked against the standard). ADR 0003.
- Confidence: BBN, Dempster–Shafer, a single score. ADR 0004.
- Criterion: frequentist bound only, an RR margin, or pooled cities. ADR 0005.
- Status: two-valued status. ADR 0009.
- Auth: Cloudflare Access on a draft route, or gating the whole site. ADR 0007.
- Compute: a precomputed grid, or computing in the browser. ADR 0008.
- Miles needed: re-running the sampler inside a search. ADR 0013.
- Run identity: database sequence ids (no reproducibility guarantee). ADR 0014 and ADR 0015.

## Out of scope
The non-goals (a)–(g) in decision.md: no general case editor; no company's case and no logos; no evidence for the architectural or behavioral branches; no road-digital-twin integration; no SACM export and no GSN modules; no BBN or Dempster–Shafer numbers; no paid data and no reproduced paywalled standard text.

## Further notes
- Statements about paywalled standards (ISO 21448, ISO/TS 5083) are marked as secondary. The UL 4600 wording is checked against the free digital view before release.
- The walkthrough doc is part of the product, for the owner persona (AC-47).

## Spec review
Reviewer verdict: round 1 fail (19), round 2 fail (10), round 3 fail (7: miles-needed third outcome, results line in headline, traceability wording, cause list, refs, walkthrough markers, defeater statuses), all addressed 2026-12-08. Further review folds into the stage 05 challenge (G09) under the 2-round budget.
