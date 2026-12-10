# Decision: AV safety case (structured safety argument)

Verdict: **go**    Date: 2026-12-08    Accepted by operator: yes, 2026-12-08

## Problem
The operator is a road-safety PhD targeting AV safety roles (safety metrics, collision-risk modelling, SPIs, benchmarking against human drivers). Postings and interviewers keep asking for safety-case experience (GSN/CAE, UL 4600, ISO 21448), and the operator has none on record (job-hunt gap answers, 2026-10-25). Source: the operator's brief, 2026-12-02, and the job-hunt-targets memory.

## Users
| Persona (hypothesis) | Source | Job to be done |
|---|---|---|
| AV safety interviewer / hiring manager (Nuro, Waymo, Motional, Zoox) | operator, Q21 | When I screen a candidate, I want to probe their safety-case reasoning, so I can judge fit. |
| Recruiter | operator, Q21 | When I skim a portfolio link, I want the headline and its credibility in 30 s, so I can decide whether to forward the candidate. |
| Operator (owner) | operator, Q9/Q21 | When I prepare for an interview, I want a case I can explain line by line, so I can truthfully claim personal-project safety-case experience. |

## Success metrics
| Metric | Target | Measured by |
|---|---|---|
| Well-formedness | 0 violations: every claim supported or undeveloped, no orphans, GSN v3 link rules hold | `scripts/gate.sh` well-formedness step; gsn2x check |
| Traceability | 100% of input values trace to a cited source and 100% of model outputs to a reproducible run id; structural counts are computed from the case | gate step: every number in the snapshot has a `source` or `run_id` |
| Interviewer depth | ≥ 13 of 15 probe questions answered by the site plus the walkthrough | stage 11 judge (fresh agent, interviewer persona) |
| Recruiter skim | headline found in ≤ 30 s at phone width | stage 11 judge (recruiter persona), 375 px |
| Accessibility | WCAG 2.2 AA | axe in the UI gate; manual keyboard pass |
| Performance | public page LCP ≤ 2.0 s, lab, Lighthouse mobile preset, median of 3 (field p75 read after launch) | Lighthouse in the full gate |
| Ownership | operator passes a 30-minute mock interview on the case | stage 11 validation, operator-run |

## Scope
- Doing: a thin top-level GSN case (architectural, behavioral, in-service, monitoring) with the in-service collision-rate branch developed (3 cities × 3 outcome levels); a hierarchical Bayesian model with uncertain benchmarks and a sensitivity analysis; miles needed; a defeater ledger, including the VRU risk-transfer defeater from NHTSA SGO; argument, ODD and defeater coverage; a public viewer (GSN and CAE views, evidence drill-down, methodology, sources, calculations); an owner control panel (parameters, re-run, publish) behind the Papyrus account; a draft view with a diff against the release; a walkthrough doc; the Papyrus card.
- Not doing (non-goals): (a) a general assurance-case editor (structure is edited in YAML through git); (b) any claim to be a company's case, and no logos; (c) evidence for the architectural or behavioral branches; (d) road-digital-twin integration; (e) SACM export or GSN modules; (f) BBN or Dempster–Shafer numbers; (g) paid data or reproduced paywalled standard text.

## Constraints
Deadline: none fixed; the operator chose "full factory, no rush" (2026-12-08), and the job hunt ends around 2026-12-25 · Budget: no paid services · Compliance and data: public data only, every figure cited, Waymo hub CSVs not committed · Platforms: desktop and phone browsers; the API runs on the box.

## Build versus buy
gsn2x (MIT) is reused as the conformance checker and SVG fallback. It cannot do our viewer, defeater ledger or coverage. The other assurance tools (AdvoCATE, CertWare, D-Case, Isabelle/SACM, Trusta, Clarissa) are dormant, Eclipse-bound, commercial or unlicensed (see research/01). PyMC or plain numpy is used for the model, and an existing Papyrus account is used for auth.

## Risks and operator gates
| Risk | Impact | Mitigation or operator gate |
|---|---|---|
| Unverified standard text (ISO 21448, ISO/TS 5083 paywalled; UL 4600 wording from the 2019 draft) | wrong citation in an interview | mark each such source as secondary; operator checks UL 4600 against the free digital view |
| Waymo hub terms unstated | licence problem | use paper figures plus typed totals only (ADR 0006) |
| Box shared with Librarian production | resource contention | API is light; guests read the static snapshot (ADR 0008) |
| Papyrus OAuth client registration | blocks the control panel release | papyrus-home job, a cross-job blocker (operator gate) |
| Operator review time | ownership claim fails | walkthrough plus line-by-line review of the claims and stats code (operator gate) |

## Reasons for the verdict
- Closes the top recorded gap for the operator's highest-priority role family.
- Builds on the operator's real expertise (Bayesian safety statistics), so the claim of experience is true.
- Public data is sufficient, and every decision has a primary source (research/01–05).
- The scope is bounded by explicit non-goals.

## Parked questions
- UI direction and visual design: the operator, at stage 06.
- Exact SGO extraction rules (which fields define VRU and dedup): stage 04, the operator reviews.
- Card design: the operator, at the papyrus-ai.net card stage.
