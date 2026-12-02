# Published AV safety cases: structure, metrics, human benchmarking

Researched 2026-12-02. Primary sources only. "p." = PDF page footer number. Items marked **[secondary]** or **[not found]** are flagged honestly.

## 1. Waymo

**Sources:** Webb et al. 2020, https://arxiv.org/pdf/2011.00054 ; Favaro et al. 2023, https://arxiv.org/pdf/2306.01917 (also waymo.com/safety) ; Safety Impact hub, https://waymo.com/safety/impact/

**Top claim.** Absence of Unreasonable Risk (AUR) is "the top-level goal of Waymo's Safety Case" (Favaro, Exec. Summary p.3; s2.1 p.10). Webb s"Readiness Determinations" (pp.26-28): approve when the ADS "is ready for the new conditions without creating any unreasonable risks to safety".

**Decomposition.**
- Webb 2020 (pp.2-4 summary): three layers, hardware, ADS behavioral, operations, under safety governance (Safety Board). Behavioral capabilities: avoid crashes, complete trips, follow rules. Methods: hazard analysis, scenario-based verification, simulated deployments.
- Favaro 2023 s2.2: AUR decomposed by hazard class: **architectural, behavioral, in-service operational**. Each class needs explicit acceptance criteria (ACs) (s2, p.10-11). Footnote 22 (p.14): there is no 1:1 mapping to ISO 26262 / SOTIF / cybersecurity.
- ACs are predicated on safety performance indicators (SPIs) at points along a causal chain. Collision counts are lagging indicators; indicators early in the chain are leading (fn 25, p.14).
- Behavioral ACs sit in a 5D space (s2.3, pp.15-19): severity potential (AIS scale), conflict role (initiator/responder), behavioral capability (regulatory compliance / conflict avoidance / collision avoidance), ADS functionality status (nominal/degraded), aggregation (event-level/aggregate). Coverage of this space is the argument's completeness check.
- Claim template per AC (s4.2, p.29): *Claim*: AC provides an explicit criterion... *SC1*: criterion is reasonable. *SC2*: methodology gives credible evidence the criterion is met.
- Case Credibility Assessment (s4.1, pp.25-27): argument credibility (reasonableness, suitability) plus evidence credibility (confidence, coverage).
- Format: natural-language tables, no GSN. Added "Limitations/Scope" and "Counter-argument" columns to fight confirmation bias, citing Leveson's critique of GSN (p.29-30).

**Evidence.** Simulated deployments (log replay; on-road with counterfactual simulation of disengagements), closed-course tests, hazard analysis, public-road data (Webb pp.19-23). Webb says neither pure simulation nor pure driving suffices (p.21).

**Metrics.** Collision rate by severity; injury risk via AIS; Webb says criteria are "conservative, rate-based" and weight highest-severity events, e.g. VRU injury (pp.22-23, 27).

**Human benchmark.** Webb s"human benchmark" (pp.21-23): "at least as safe as a human driver" has no fully satisfactory metric; a licensing test is "too low a bar"; "behavior of drivers at their worst" is not enough. Waymo uses a "nominal safe driver" benchmark tailored per ODD, compared by severity level, plus a human reference model for how others would have reacted. Comparisons are "just one among many" methodologies (p.23). Favaro s2.3.2 adds the initiator/responder split to capture novel ADS risks beyond human-use cases (p.17).

**Safety hub (current).** Rider-only crash rates vs. human benchmark: serious injury or worse, any injury, airbag deployment, VRU injury crashes. Benchmark: state police-reported crashes and VMT, surface streets, 4 cities, reweighted to where Waymo drives, with a 32% under-reporting correction on any-injury only. 271.3M rider-only miles through June 2026 (hub page, "Methodology"/data table). The hub is a lagging-indicator monitor of the safety case.

## 2. Aurora (https://safetycaseframework.aurora.tech ; blog https://aurora.tech/blog/safety-case-framework-development-and-tailoring)

**Top claim:** "Our Self-Driving Vehicles are acceptably safe to operate on public roads" (framework site, overview; announcement blog).

**Decomposition.** Five principle goals, GSN-style numbering (G/S nodes):
- G1 Proficient: "acceptably safe during nominal operation". Subgoals: G1.1 development processes, G1.2 performance in ODD, G1.3 testing and release, G1.4 operated per concept, G1.5 legal compliance.
- G2 Fail-Safe: rate of failure reasonably low (G2.1.1) and fault mitigation effective (G2.1.2).
- G3 Continuously Improving: SPIs defined, measured, analyzed (G3.1); proactive and reactive anomaly processes (G3.2, G3.3).
- G4 Resilient: collision harm mitigation, foreseeable misuse, cybersecurity.
- G5 Trustworthy: safety culture, stakeholder engagement, external evidence, independent review.

**Depth.** Public page lists about 300 goals, max depth 5 (my count from the page markup). G1.2.3 breaks into subsystems (perception, maps, planning, localization, control), each with "designed with sufficient availability and redundancy" and "performance is suitable for the ODD". Many nodes are process claims (training, audits). Scope is the whole "Self-Driving Enterprise", not just the vehicle (blog). Evidence is not shown in the public portion; the VSSA explains application.

**Metrics/benchmark:** G3.1.1-G3.1.7 require SPIs across enterprise, autonomy, off-board and culture, with measurement and effectiveness checks. The public framework does not state a numeric human-benchmark target **[not found]**.

## 3. Nuro

- https://nuro.ai/safety (read 2026-12-02): Safety Management System with four components (Company Policy, Risk Management, Safety Assurance, Safety Promotion); staged V-model V&V; simulation, track testing with zero-occupant vehicles, supervised on-road tests; "2M+" autonomous miles "without an at-fault incident". No safety case document, no human benchmark, and no low-speed or no-occupant argument on the page.
- Nuro's 2018-era VSSA was reported (33 pages) by Smart Cities Dive: https://smartcitiesdive.com/news/self-driving-startup-nuro-delivers-safety-report-to-feds/532455 **[secondary]**.
- Primary regulatory material: NHTSA Federal Register notice (2020-02-11), Nuro R2X exemption, https://www.govinfo.gov/content/pkg/FR-2020-02-11/html/2020-02668.htm. R2X is L4, max 25 mph, no occupants, so occupant-protection FMVSS do not serve their purpose. This is the nearest thing to a public "no occupants" safety argument: it removes occupant-risk from the case and shifts weight to VRU and other-road-user risk.
- **[not found]** A public Nuro safety-case structure or SPI list. Interview prep must infer from UL 4600 / SOTIF (job posting mentions a traceable, audit-ready safety case, **[secondary]**).

## 4. Zoox (https://zoox.com/journal/safety-case-framework ; PDF https://www.datocms-assets.com/134289/1786550724-zoox-safety-case-framework-2026.pdf)

This is the closest published match to our project.

- **Claim (p.2):** the safety case "quantifies the safety of our robotaxis within the target ODD"; target "significantly safer than a human driver".
- **Decomposition (p.4):** three domains within a target ODD: autonomy behavior safety, robot platform safety, operational safety. "Safety clearance" is the gate before any safety-relevant software, hardware or ops change; the case is updated and combined risk must meet target. Total residual risk aggregated quantitatively.
- **Primary metric (pp.4-5):** CIF, Collision / Injury (MAIS1+) / Fatality, in miles per event, counting harm to occupants, VRUs and other-vehicle occupants. Estimated from simulation plus real-world data.
- **Benchmark (p.6):** NHTSA CRSS and FARS, FHWA SHRP2 and annual VMT, adjusted for road speed and the ODD's speed-segment mix; validated against Zoox fleet logs. "Significantly" is not quantified (stated gap).
- **Supplementary metrics (p.7):** rare collision-avoidance test set (must match or beat nominal human drivers in simulation), ISO 26262 platform requirements, rules-of-road, near-miss and operational metrics. Admits a pure severity/likelihood metric "is not sufficient" for rare scenarios.
- **Evidence (pp.8-10):** synthetic-scenario simulation optimized to find collisions, weighted by real exposure; log replay; closed-course structured tests; supervised on-road validation; STPA/FMEA/FTA/HARA, FMEDA, SiL/HiL fault injection.

## 5. Motional (https://motional.com/sites/default/files/inline-files/Motional_Voluntary_Safety_Self-Assessment_2026.pdf)

- **Claim (VSSA 2026, s3.2, p.8):** the safety case demonstrates "absence of unreasonable risk" through organizational responsibility, system resilience and competent driving.
- **Three pillars (p.8):** Operate with Responsibility (SMS, culture, lifecycle); Architect for Resilience (redundancy, fault tolerance, MRC transitions, cybersecurity, misuse); Drive with Competency (SOTIF; "meets or exceeds that of a competent human driver"; evidence from high-fidelity simulation, closed-course and public-road data).
- **Basis (s3.1, p.7, and safety-case page):** safety case informed by Safety Risk Management, Safety Assurance and Safety Investigation programs; reviewed on design, software, ODD changes or monitoring findings. UL 4600 primary basis (safety case page; secondary-confirmed via search summary).
- **SPIs (s3.3, Metrics Monitoring, ~pp.10-11):** tracked across Operational, Organizational, Product and Workplace safety, leading and lagging, thresholds escalate into a Safety Risk Register.
- **Benchmark:** the VSSA only cites peers' published human-benchmarked results (s2.2, p.3) and states "2 million autonomous miles... without an at-fault incident"; no own quantitative benchmark **[not found]**.

## 6. NHTSA AV STEP (briefly)

- NPRM, 90 FR 4130 (2025-01-15), https://www.govinfo.gov/content/pkg/FR-2025-01-15/html/2024-30854.htm: applicants submit a safety case plus independent third-party assessment. No required format; mentions ANSI/UL 4600 only as an example framework (fn 143). Nine minimum aspects reviewed: safety risk assessment, risk management, system evolution, **safety performance indicators** (appropriate SPIs and thresholds), conformance with traffic law, vehicle fallback and assistance, and others (s IV, safety case assessment).
- **Withdrawn:** NHTSA withdrawal notice (Docket NHTSA-2024-0100, scheduled for FR 2026-06-26), https://public-inspection.federalregister.gov/2026-12980.pdf, cites low participation interest and complexity. Treat AV STEP as a design reference, not live regulation.

## Patterns to copy

1. Top claim as AUR or "acceptably safe in ODD" with explicit decomposition by risk source: Waymo (Favaro s2.2) and Zoox three domains (p.4). Our "collision risk acceptably low vs human benchmark" claim fits Zoox's framing directly.
2. Every acceptance criterion carries three things: rationale that the threshold is reasonable (SC1), credible evidence it is met (SC2), and limitations plus counter-argument (Favaro s4.2, pp.29-30). Model as required fields.
3. Severity-tiered rate metrics (collision, injury, fatality / serious injury), per ODD, with VRU emphasis (Zoox p.5; Waymo hub; Webb p.22).
4. Benchmark built from named public datasets, adjusted to ODD speed/road mix, with stated uncertainty and under-reporting corrections (Zoox p.6; Waymo hub methodology). Record benchmark provenance as data.
5. Lagging plus leading SPIs, thresholds, and a clearance gate re-run on change (Favaro fn 25; Zoox p.4; Motional s3.3; Aurora G3.1).
6. Supplement aggregate rates with a scenario test set for rare events (Zoox p.7) because rates cannot cover them.
7. Aurora-style numbered goal/strategy tree for machine readability; Waymo-style coverage check over an AC dimension space as a completeness test.
8. Safety case is a living artifact tied to release/ODD-expansion decisions, with gradual scaling (Webb pp.26-27; Motional s3.2).

## What an interviewer would expect a candidate to know

- AUR definition and why "safer than human" is a benchmark choice, not a definition (Webb p.21-23; Favaro s2.1).
- Difference between lagging and leading indicators and where each sits in a safety case (Favaro fn 25).
- Why benchmark choice is contestable: average vs "nominal safe driver", under-reporting, ODD mismatch, severity coding (Webb pp.21-23; Waymo hub).
- Statistical limits: miles needed to show fatality-rate parity are impractical, hence simulation and scenario evidence (Webb pp.20-21 "simulated deployments"; Zoox pp.7-9).
- Standards triad: ISO 26262 (faults), ISO 21448 SOTIF (performance limits), UL 4600 (safety-case structure); Favaro says no 1:1 mapping (fn 22).
- GSN vs claim-argument-evidence tables and confirmation-bias critique (Favaro p.29).
- Nuro-specific: no occupants and 25 mph change the harm model (R2X exemption notice) so VRU/third-party risk dominates; expect to reason about SMS and V&V without a published case.
- Motional-specific: UL 4600 basis, SMS pillars, SPI domains, Safety Risk Register.
- Waymo-specific: three hazard classes, five AC dimensions, CCA, readiness determination per software/ODD change.

## Gaps

No public Nuro safety case or SPI list; Aurora gives no numeric benchmark; Zoox does not define "significantly safer"; Motional gives no own benchmark. Waymo's hub "last updated" date not stated on page.
