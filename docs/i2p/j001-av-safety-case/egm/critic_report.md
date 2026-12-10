# Goldfish Review Report

**Target:** `docs/i2p/j001-av-safety-case/spec.md` (full file, L1-185)
**Mode:** REVIEW, stage 7 (Critic Review)
**Standard:** `feature-spec-standard.md` (egm 0.1.1)
**Context given to reviewers:** plan.md, decision.md, CONTEXT.md, ADRs 0001-0014, research notes 01-05

## Reviewer Status

| Reviewer | Status | Verdict |
| --- | --- | --- |
| `egm-design` | completed | FAIL (2 Blocker, 16 Major, 8 Nit as raised) |
| `egm-structural` | completed | FAIL (2 Blocker, 7 Major, 11 Nit as raised) |
| `egm-style` | completed | FAIL (1 Blocker, 17 Major, 16 Nit as raised) |

**Consolidated after deduplication:** 2 Blocker, 34 Major, 23 Nit.

Severity notes:
- Every reviewer raised "No Risks & Limits section". Structural rated it Blocker; design and style rated it Major. It is filed as Major here, by majority.
- The performance-target conflict was rated Major by structural and Nit by design. It is filed as Major because the plan and decision state a gate that the spec says cannot be enforced.

---

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. Release tag and published run can disagree on inputs, claim ids, threshold text and code SHA - Severity: Blocker
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** L30, L32, L34-40; AC-38 to AC-41 (L98-101). Related: ADR 0005 L3, ADR 0011 L3, plan L56-57 and L117.
* **Discrepancy Description**:
  - L32 says a release covers "structure, text, defeaters". It does not say whether `inputs.yaml` belongs to the release or to the run, yet `run_id` (L30) hashes the inputs file.
  - If a run made against main's inputs is published onto an older release tag (AC-41), the page can show the tag's k/m/b next to results computed from different k/m/b. That breaks the traceability promise in L6.
  - Claim status depends on the case: open defeaters and structure (L36-40). The spec never says which case version a run's stored statuses (AC-39) were computed against, so the comparison in AC-40 may not match what publishing produces.
  - If main renames, adds or removes a rate-ratio claim id, the run's results no longer map onto the tag. The spec does not say whether publishing then fails or silently drops results.
  - ADR 0005 makes the threshold a context element of the case, i.e. release text. J-5 changes it at run time to 0.99. Guests would see 0.95 in the text next to results judged at 0.99.
  - "git SHA" in L30 does not say whether it is the API image's SHA or the read-only clone's SHA.
* **Rationale & Recommendation**: Add a composition-rule paragraph that settles each point:
  - Whether inputs are pinned by the release or by the run.
  - Publishing is refused unless the run's case/inputs match the tag, or the run is recomputed against the tag at publish time.
  - Claim ids in the run must equal those in the release case, otherwise publishing fails.
  - Threshold and prior context text is rendered from run parameters.
  - "git SHA" means the SHA of the code that executed the model.

  Add one AC for each mismatch case.

### B2. No Alternatives Considered section, and the ADRs do not fill the gap - Severity: Blocker
* **Reviewer Lens:** `egm-design`, `egm-structural`, `egm-style`
* **Affected Scope:** Whole document. No H2 covers alternatives; Implementation decisions (L159-167) only points at ADRs.
* **Discrepancy Description**:
  - The standard's Alternatives Rule fails a spec that "proposes a single path without proving that other viable designs were considered and rejected for specific, documented reasons."
  - The spec rejects no alternative anywhere and does not say that the alternatives live in the ADRs.
  - The ADRs themselves fall short:
    - ADRs 0002, 0006, 0009, 0013 and 0014 list no considered options. They cover the thin-top structure, evidence sourcing, the status rule, the miles-needed method and the run identity.
    - ADR 0005 L7 lists three options (frequentist upper bound, RR < 0.8 margin, pooled ratio) but gives a rejection reason only for pooling (Simpson's paradox).
* **Rationale & Recommendation**:
  - Add an H2 "Alternatives considered", placed after Solution/Architecture.
  - Give one row per load-bearing decision: case shape, notation, confidence method, acceptance model, status rule, miles-needed method, compute placement, auth, release model, run identity. Each row names the rejected option, states the concrete trade-off and links the ADR.
  - Supply the missing rationales in ADR 0005, e.g. "why not the Kusano Clopper-Pearson bound?".
  - Add considered options to ADRs 0009, 0013 and 0014, e.g. a three- vs four-valued status rule (with `sustained`), hierarchical re-simulation vs the closed form, and UUID vs content hash.

---

### M1. No Risks & Limits section - Severity: Major (structural rated Blocker)
* **Reviewer Lens:** `egm-structural`, `egm-style`, `egm-design`
* **Affected Scope:** Whole document. Only Further notes L180-181 touches a risk.
* **Discrepancy Description**:
  - The standard requires the spec to name its own constraints, failure modes, security implications and limits.
  - Risks live only in decision.md (L36-43) and plan.md (threat model L80-96, risks L122-129), and the spec neither links nor summarises them.
  - Limits stated nowhere in the spec:
    - Waymo figures stand in for the fleet.
    - The serious-injury outcome has only 2 events.
    - The miles-needed estimate ignores partial pooling.
    - Byte-identical runs hold only on the same host.
    - gsn2x may reject `x-` keys.
    - The UL 4600 text comes from the 2019 draft.
    - The top claim cannot be `supported` (M3).
    - Data availability (M12), MC precision (M10) and the deadline (M18).
* **Rationale & Recommendation**:
  - Add an H2 "Risks and limits" before Out of scope.
  - Use a table: risk or limit, impact, mitigation, owning AC/gate/ADR.
  - Link the plan's threat model rather than copying it.

### M2. Status rule lets an undeveloped strategy make its parent `supported` - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** L37, L39, L40; AC-3 (L47), AC-8 (L52), AC-17 (L65).
* **Discrepancy Description**:
  - AC-3 allows a strategy to be marked undeveloped. Such a strategy has no supporting claims.
  - Under L39 the parent's support set is then empty, and L40 ("else `supported`") returns `supported`. L37 covers undeveloped claims only.
  - The one-fixture-per-rule-line test in AC-17 would not catch this.
* **Rationale & Recommendation**: Add a rule line: "a claim with an empty support set, or supported by an undeveloped strategy, is `unsupported`". Add a fixture for it.

### M3. The top claim is `unsupported` by design, so the headline status carries no information - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** L6, L34-40; AC-8 (L52), AC-10 (L54), AC-28 (L84); J-2 (L18); V-2 (L117).
* **Discrepancy Description**:
  - The architectural and behavioral leaves are always undeveloped (AC-8), the leading SPI is undeveloped (AC-10), and all supports are required (L40).
  - So the top claim, and the in-service branch claim, are always `unsupported` whatever any run says.
  - AC-28 puts that status in the headline, and J-2/V-2 expect a reader to state "what it concludes" from it. Without context it reads as a failed case.
* **Rationale & Recommendation**:
  - State the outcome explicitly in Destination or Solution.
  - Require the headline to explain it, e.g. "unsupported by design: 2 of 4 branches deliberately undeveloped", and make the rate-ratio results line the primary conclusion.
  - Add an AC that asserts the explanation is present.

### M4. Defeater cap rule is ambiguous, and the like-for-like defeater cannot affect any visible result - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** L36; AC-27 (L79); AC-28 (L84).
* **Discrepancy Description**:
  - In L36, "its strategy" could mean the strategy below the claim (supporting it) or the strategy above it.
  - "Evidence supporting it" does not say whether only directly linked evidence counts or evidence anywhere in the subtree.
  - D-benchmark-like-for-like sits on the in-service strategy, so it caps only the in-service claim, which is already `unsupported` (M3). The nine leaf claims counted in the AC-28 results line are never affected, so the most-probed doubt has no visible effect.
* **Rationale & Recommendation**:
  - Rewrite L36 precisely, e.g. "the claim, the strategy directly supporting it, or evidence directly linked to it", and say whether the cap then propagates only through L40.
  - Decide where like-for-like attaches: each leaf's evidence-incorporation inference, or the benchmark evidence as an underminer.
  - Record the effect on the leaf counts in AC-27.

### M5. Branch membership for m|n and defeater coverage is undefined - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** AC-22 (L74), AC-26 (L78), AC-32 (L88).
* **Discrepancy Description**:
  - The spec never says which defeaters belong to a branch.
  - A defeater on the top claim or the top strategy has no clear branch.
  - Elements shared across branches in the DAG have no rule either.
* **Rationale & Recommendation**: Define it, e.g. "a defeater belongs to the branch whose subtree contains its target; defeaters above the branches are reported at case level".

### M6. Evidence attached to a defeater is flagged as an orphan by AC-4 - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** AC-4 (L48), AC-19 (L67), AC-27 (L79); plan L53 (`defeater: {..., evidence?[]}`).
* **Discrepancy Description**:
  - AC-19 makes the SGO VRU shares evidence on the VRU risk-transfer defeater only.
  - If that evidence is referenced only from a defeater's `x-` evidence list, AC-4 ("linked from no claim or strategy") fails the build.
* **Rationale & Recommendation**: Either count defeater-evidence references as links in AC-4, or model the VRU evidence as a GSN v3 Counter Solution with `challenges`. Add a fixture.

### M7. "GSN v3 dialectic" defeaters (ADR 0003) contradict the `x-` defeater model (ADR 0014, plan) - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-structural`
* **Affected Scope:** L11 ("YAML, GSN v3"), AC-6 (L50), AC-21 (L73); ADR 0003 L3 vs ADR 0014 L3; plan L52-53.
* **Discrepancy Description**:
  - ADR 0003 says defeaters use the GSN v3 dialectic extension (Counter Goal / Counter Solution, `challenges`).
  - ADR 0014 and the plan put defeaters under `x-` keys with SEI types and eliminated/open/residual statuses, none of which exist in GSN v3.
  - So gsn2x (AC-6) never sees the defeaters, and the GSN v3 conformance claim is false for them.
  - The spec never mentions the `x-` extension-key rule that governs the schema checked by AC-1 and AC-6.
* **Rationale & Recommendation**:
  - Either amend ADR 0003 (defeaters are an SEI/Assurance 2.0 extension outside GSN v3), or emit CG/CSn plus `challenges` alongside the `x-` ledger.
  - State the `x-` rule in the spec and cite ADR 0014.

### M8. The lagging SPI claim is `supported` just by linking evidence, ignoring its threshold - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** L38; AC-10 (L54); CONTEXT.md L138-139.
* **Discrepancy Description**:
  - An SPI is "a metric with a threshold" (CONTEXT.md, and UL 4600 16.3.2). Yet L38 marks the claim `supported` even when the measured SPI breaches its threshold.
  - The spec gives no metric, threshold or source for the SPI. If the metric is the injury rate, it double-counts the rate-ratio claims.
* **Rationale & Recommendation**:
  - Specify the lagging SPI's metric, threshold and source.
  - Make its status `supported` only when the threshold comparison passes, and `defeated` when it is violated.
  - Add an AC and a fixture.

### M9. A confirmed rebutting defeater has no status that defeats its target - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** L36; AC-21 (L73), AC-27 (L79); ADR 0009 L5; research/04 L28, L70-71.
* **Discrepancy Description**:
  - The only defeater statuses are eliminated, open and residual. A proven VRU risk transfer can only be `open` (caps the claim at `unsupported`) or `residual` (no effect). It can never make the claim `defeated`.
  - ADR 0009 says "only contrary evidence defeats a claim", but AC-19's evidence is contrary evidence that structurally cannot defeat anything.
  - The research recommended a `sustained` status, and no ADR records why it was dropped.
* **Rationale & Recommendation**: Either add `sustained` (target becomes `defeated`), or record the rejection in ADR 0009 and require `residual` on a rebutter to carry a risk rationale. Add an AC either way.

### M10. Monte Carlo error decides status at high thresholds - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** L28 (threshold up to 0.999), L35; AC-14 (L62), AC-16 (L64); J-5 (L21).
* **Discrepancy Description**:
  - At 0.999 with about 4,000 draws, the decision rests on about 4 tail samples; at 0.99 it rests on about 40. Status can flip with the seed.
  - AC-16 (byte-identical reruns) hides this rather than fixing it.
  - The spec sets no draw count, ESS floor or MCSE rule.
* **Rationale & Recommendation**: Pick one of the following and add an AC for it:
  - Compute P(RR < 1) by Rao-Blackwellization over the hyperparameter draws.
  - Require ESS/MCSE bounds and treat |P - threshold| < 2·MCSE as `unsupported`.
  - Cap the threshold at what the draw budget supports, and emit the MCSE.

### M11. Model structure is underspecified: hierarchy scope, spread 0, fits per spread, run-time budget - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** L28, L163; AC-14 (L62), AC-15 (L63); NFR "model run ≤ 120 s on the box" (L123-127); ADR 0005 L3.
* **Discrepancy Description**:
  - ADR 0005's Normal(μ, τ) does not say whether μ and τ are per outcome level (three hierarchies) or shared across all nine cells. The two give materially different results.
  - Spread 0 makes the lognormal degenerate (σ = 0).
  - The spec does not say whether each spread is a separate fit (up to 5 per run).
  - It does not say whether benchmarks are correlated across outcomes.
  - The 120 s target names no parameter set and no hardware.
* **Rationale & Recommendation**:
  - Write out the likelihood and priors with indices.
  - State the fits per spread, the draw counts and how spread 0 is handled.
  - Budget the 120 s against the worst-case parameter set on a named host.

### M12. Per-city outcome counts and human VRU shares are not confirmed in the allowed sources - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** AC-9 (L53), AC-12 (L60), AC-19 (L67), AC-20 (L68); ADR 0006; research/05 L33-36, L64, L76-95.
* **Discrepancy Description**:
  - The nine claims need nine city × outcome fleet counts. Research/05 records only all-location counts (48/18/2), and the hub CSVs are banned.
  - No source for the per-city human VRU crash share is identified.
  - The exposure windows are mixed: Kusano 2025 (56.7M miles), hub totals (271.3M miles) and Scanlon 2022 benchmarks.
  - The spec does not say which Scanlon any-injury row is used, unadjusted or Blincoe-adjusted (SF: 3.98 vs 5.82 per million miles).
* **Rationale & Recommendation**:
  - Add a data-availability gate before ticket 1: confirm each (k, m, b) triple and each per-city VRU share with a locator.
  - Pin one exposure window and one benchmark row per outcome, and record the choices in ADR 0006.
  - If per-city counts do not exist, revise AC-9.

### M13. Miles-needed edge cases are undefined, and J-3 assumes a single failing serious-injury claim - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`, `egm-structural`
* **Affected Scope:** AC-18 (L66); J-3 (L19); user story 7 (L144); ADR 0013.
* **Discrepancy Description**:
  - The approximation can find the criterion already met at Δm = 0 for a claim the hierarchical model marks `unsupported`. No output is defined for that case.
  - The bisection has no bracket or upper cap.
  - A spread set of {0} gives σ = 0 in branch (b), which divides by zero.
  - J-3 and story 7 say "the serious-injury claim", but AC-9 defines three. If all three come out `supported`, J-3 has no observable success.
* **Rationale & Recommendation**:
  - Define the Δm = 0 outcome (e.g. "met under the planning approximation"), the bracket and cap, and σ = 0 handling.
  - Reword J-3 and story 7: "miles needed (or 'not attainable') for each unsupported serious-injury-or-worse claim", with a defined success when none is unsupported.

### M14. The "planning estimate" label for miles needed is missing from the viewer ACs - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-30 (L86), AC-32 (L88), J-3 (L19); ADR 0013.
* **Discrepancy Description**: ADR 0013 says the result can differ from the hierarchical posterior in either direction and is therefore labelled a planning estimate. No viewer AC requires that label.
* **Rationale & Recommendation**: In AC-30 and AC-32, require the label "planning estimate" and a link to the method on the methodology page.

### M15. Run identity: failed runs block retries, host scope is dropped, hashing is not canonical, seed is unbounded - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`, `egm-structural`
* **Affected Scope:** L28, L30; AC-16 (L64), AC-38 (L98); ADR 0014; plan L57.
* **Discrepancy Description**:
  - AC-38 returns 200 with the existing run for identical parameters, so a failed or timed-out run can never be retried.
  - AC-16 promises byte-identical results unconditionally, but ADR 0014 and the plan limit determinism to one host. Build runs on another host get the same `run_id` with possibly different bytes.
  - L30 drops ADR 0014's "canonical JSON" qualifier. The spread set is not sorted or de-duplicated before hashing, and floats are not canonicalised.
  - The seed has no range, and NumPy rejects seeds below 0 or at 2^32 and above.
* **Rationale & Recommendation**:
  - Exclude `failed` runs from de-duplication.
  - Either add an environment fingerprint (image digest) to the hash, or restrict model runs to the box image.
  - Scope AC-16 to "on the same host".
  - Define canonicalisation and cite ADR 0014 at L30.
  - Bound the seed to [0, 2^32-1] and test the boundary in AC-38.

### M16. A new release never reaches guests until a run is published, and concurrent publishes are unordered - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** L32; AC-41 (L101), AC-42 (L102).
* **Discrepancy Description**:
  - L32 says "Guests see the latest release", but the only rebuild trigger is publishing a run.
  - No operation publishes a new tag with the current run, and the current run may not fit a tag whose claim ids changed (B1).
  - Two racing publish jobs can leave the live site out of step with the `publications` table.
* **Rationale & Recommendation**:
  - Add a "publish release" path, or state that a release becomes visible only on the next run publish.
  - Serialise publish jobs, and add an AC that the latest publication equals the live snapshot hash.

### M17. The ES256/JWKS assumption about Papyrus Supabase tokens is unverified - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** AC-36 (L96); ADR 0012.
* **Discrepancy Description**:
  - Supabase signs with HS256 unless asymmetric keys are enabled, and the spec rejects HS256 outright.
  - Nothing records that the Papyrus project issues ES256 tokens with a JWKS, or what `iss` and `aud` the OAuth 2.1 flow produces.
  - A wrong assumption here blocks the whole owner panel.
* **Rationale & Recommendation**: Confirm the algorithm, JWKS URL, `iss` and `aud` in the papyrus-home dependency, record the values in ADR 0012, and gate the auth ticket on that confirmation.

### M18. Scope is not split across the 2026-12-25 deadline - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Whole spec; decision.md L31; plan L127.
* **Discrepancy Description**:
  - The owner panel depends on a cross-job papyrus-home OAuth ticket.
  - The publish pipeline, CAE view, draft diff and walkthrough are all in scope.
  - Only the plan mentions shipping the public site first, and only as a risk response. The ACs carry no release split.
* **Rationale & Recommendation**: Tag each AC release 1 (public viewer: AC-1 to AC-35, AC-42, AC-47) or release 2 (owner panel: AC-36 to AC-41, AC-43 to AC-46), so the portfolio link ships independent of OAuth.

### M19. The spec's claim status rule has drifted from ADR 0009, and ADRs 0009 and 0013 are still "proposed" - Severity: Major
* **Reviewer Lens:** `egm-structural`, `egm-design`
* **Affected Scope:** L34-40, L66.
* **Discrepancy Description**:
  - L38 (other leaf claims with evidence) and L39 (strategies have no status) are attributed to ADR 0009 but are not in it.
  - Both ADRs are still "Status: proposed", while the spec treats them as settled.
* **Rationale & Recommendation**:
  - Amend ADR 0009 to include L38-39, or mark those lines as spec-level extensions.
  - Record operator acceptance of ADRs 0009 and 0013 before implementation.

### M20. ADR cross-references are incomplete, and one points to the wrong ADR - Severity: Major
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** L3, L30, L32, L84, L160-165; AC-7, AC-36, AC-37.
* **Discrepancy Description**:
  - Never cited: ADR 0001 (the disclaimer in AC-28), 0002 (branch shape, AC-7/8), 0011 (release model, L32, AC-41/45) and 0012 (ES256 and owner `sub` check, AC-36/37).
  - The run-id definition at L30 does not cite ADR 0014.
  - L164 attributes claim-status propagation to ADR 0004, but the rule is ADR 0009.
* **Rationale & Recommendation**:
  - Add the missing citations.
  - Change L164 to "ADR 0004 (ledger) and ADR 0009 (status rule)".
  - Consider an ADR index block listing ADRs 0001-0014 with one-line titles.

### M21. No architecture section, and plan.md is not linked - Severity: Major
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Solution (L11-12); Implementation decisions (L159-167, esp. L167); header L3.
* **Discrepancy Description**:
  - The standard asks for component layout, data flows and ecosystem integration.
  - The spec has one paragraph and a bullet list, with no data flow from case.yaml/inputs to build, snapshot and viewer, or from API to publish job to Workers.
  - L167 defers to "plan.md (stage 04)" without a link, and L3 does not link plan.md either.
* **Rationale & Recommendation**: Expand Solution into "Proposed architecture" with a short component and data-flow list (or reuse plan.md's mermaid diagram), and hyperlink plan.md at L3 and L167.

### M22. No Goals and Non-goals headers, and the non-goal labels are dropped - Severity: Major
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Destination (L5-6); Out of scope (L176-177).
* **Discrepancy Description**:
  - The goals are only implied by Destination, and decision.md's success metrics (L15-24) are neither linked nor restated.
  - L177 restates "non-goals (a)-(g)" without the (a)-(g) labels and without linking decision.md, although other artifacts cite them by label (e.g. ADR 0011 cites "non-goal (a)").
* **Rationale & Recommendation**: Add "Goals and non-goals" (or rename Destination and Out of scope), keep the (a)-(g) labels inline, and link decision.md#scope.

### M23. Gate ids and project jargon are undefined - Severity: Major
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** L12, L26, L101, L123-127, L157, L167, L184.
* **Discrepancy Description**: A fresh reader cannot resolve these terms, and some appear in testable targets:
  - Gate ids G44, U8, G28, G43, G07 and G09, which are defined nowhere in the repository.
  - "the box".
  - "stage 04/05/11/12/13".
  - "the Papyrus account", "papyrus-home".
  - "SGO fixture".
* **Rationale & Recommendation**: Link the gate catalogue or gloss each id (e.g. "G44 Lighthouse CI"). Define the other terms at first use or in CONTEXT.md.

### M24. "Verified by" labels do not match the seam definitions - Severity: Major
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** L26; AC-13 (L61), AC-20 (L68), AC-46 (L106); Test seams (L131-135); Testing decisions (L170).
* **Discrepancy Description**:
  - L170 says tests run "at the three seams only", but three ACs fall outside them:
    - AC-13 is labelled "unit (S3 build)", though S3 is browser e2e and the check is a source scan.
    - AC-20 is a repository scan.
    - AC-46 is labelled "gate".
* **Rationale & Recommendation**: Either define a fourth category ("static/repo scan, gate") in Test seams and allow it in L170, or relabel these ACs consistently.

### M25. Performance targets conflict across the spec, plan and decision - Severity: Major (design rated Nit)
* **Reviewer Lens:** `egm-structural`, `egm-design`
* **Affected Scope:** NFR Performance row (L123); plan L105; decision.md L23.
* **Discrepancy Description**:
  - The spec gates lab LCP/TBT/CLS and explicitly does not gate field p75 or INP.
  - Plan L105 and decision L23 state "LCP ≤ 2.0 s p75 ... INP ≤ 200 ms (Lighthouse in the full gate)".
* **Rationale & Recommendation**: Align the plan and decision with spec L123: lab metrics are gated, and field p75 is read after launch.

### M26. The traceability promise is broader than AC-12 enforces - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** L6, L148 (story 11), AC-12 (L60).
* **Discrepancy Description**:
  - L6 says "every number on the site traces to a cited source or to a reproducible run".
  - AC-12 exempts structural counts, and run outputs carry a `run_id`, not a primary source.
* **Rationale & Recommendation**:
  - L6: "Every input value traces to a cited source, every model output to a reproducible run, and every structural count is computed from the case."
  - L148: "every input value".

### M27. Branch and claim names drift - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** L6, L17, L35, L51, L54, L79, L149.
* **Discrepancy Description**:
  - In-service branch: "developed collision-rate branch", "in-service operational", "in-service claim/strategy".
  - Monitoring branch: "continuous monitoring", "monitoring branch", "SPI branch".
  - Leaf claims: "city × outcome claim" and "rate-ratio claim". The latter is the CONTEXT.md term.
* **Rationale & Recommendation**: Fix one name per branch (e.g. in AC-7), use only that name afterwards, and replace "city × outcome claim" with "rate-ratio claim".

### M28. Defeater coverage duplicates m|n and invites a confidence percentage - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-22 (L74), AC-26 (L78); CONTEXT.md L76-77; research/04.
* **Discrepancy Description**:
  - Eliminated ÷ identified is m|n written as a ratio.
  - CONTEXT.md says Baconian confidence is "a count, not a probability", and lists "confidence percentage" under _Avoid_.
  - The spec never says how the two differ or how the ratio is displayed.
* **Rationale & Recommendation**: Either drop the ratio, or justify it and require that it is never shown as a confidence. Fix its display format.

### M29. J-5 promises "changed results" that a threshold change cannot produce - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** J-5 (L21).
* **Discrepancy Description**:
  - Raising the threshold to 0.99 leaves the posteriors unchanged. Only statuses and miles needed can change, and they may not change at all.
  - "Publish if the claims still hold" names no claims.
* **Rationale & Recommendation**:
  - Success: "A new run appears with its run id, parameters and claim statuses; after publishing, guests see that run id."
  - Name the publish condition explicitly.

### M30. The AC-13 digit allowlist bans labels the spec requires, and its scope is not enforced - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** AC-13 (L61), against L30, L84, L86 and user story 12.
* **Discrepancy Description**:
  - Labels such as "P(RR < 1)", "95% credible interval" and "clause 16" contain digits outside the allowlist.
  - "The only place UI text lives" is asserted but not enforced.
* **Rationale & Recommendation**:
  - Add the fixed notation tokens to the allowlist, or state that they come from the snapshot.
  - Add a lint rule against literal text in components.
  - Relabel the verification as a source scan (see M24).

### M31. AC-34 contradicts J-7 and the analytics plan - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-34 (L90), J-7 (L23), NFR L123.
* **Discrepancy Description**:
  - "Every journey ... only static assets from the site origin" is contradicted twice:
    - J-7 redirects to Papyrus sign-in, which is a different origin.
    - The Cloudflare Web Analytics beacon loads from a Cloudflare origin.
* **Rationale & Recommendation**: Limit AC-34 to J-1 to J-4, require "no request to the API origin", and list the allowed third-party origins.

### M32. The AC-25 ODD matrix is untestable, and its ISO 34503 attribution is unverified - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** AC-25 (L77); CONTEXT.md L99; research/02 L50, L55.
* **Discrepancy Description**:
  - The spec does not say whether "matrix" means per-dimension values or a cross-product.
  - "Evidence names it" has no machine-checkable meaning.
  - "City" is not an ISO 34503 dimension, and research says to confirm the attribute names.
* **Rationale & Recommendation**:
  - Define the cell (e.g. one per dimension value).
  - Define coverage, e.g. "covered if some evidence element lists the cell id in `x-odd`".
  - Reword to "dimensions informed by ISO 34503 (secondary)".

### M33. AC-47's walkthrough check targets the wrong file, and the walkthrough's audience is contradictory - Severity: Major
* **Reviewer Lens:** `egm-style`, `egm-structural`, `egm-design`
* **Affected Scope:** AC-47 (L111), V-1 (L116), Further notes L181; plan L30.
* **Discrepancy Description**:
  - The rendered `docs/walkthrough.md` contains digits by design, so "no hand-typed figures" must be checked on `docs/walkthrough.tmpl.md`.
  - "Every developed ... defeater id" misapplies "developed", which applies to claims and strategies, not defeaters.
  - AC-47 maps the walkthrough to J-1 (interviewer), V-1 uses it, but L181 says it is "for the owner persona".
  - The spec does not say whether the walkthrough is published, or which snapshot it renders from.
* **Rationale & Recommendation**:
  - Name the template as the file under test, with the AC-13 allowlist.
  - Reword to "every developed claim and strategy id and every defeater id".
  - Pick the audience, and state whether and how the walkthrough is published.

### M34. V-1 and V-3 have no judge or pass rule - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** V-1 (L116), V-3 (L118).
* **Discrepancy Description**:
  - V-1's "answered correctly" names no grader and no answer key.
  - V-3's "operator passes, self-assessed and judged" defines no bar.
* **Rationale & Recommendation**:
  - V-1: "graded against a held-out answer key by a second fresh agent".
  - V-3: state the bar (e.g. ≥ N of M probe questions answered without notes) and name the grader.

---

### N1. Seams are defined twice, with different wording - Severity: Nit
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** L26 vs L131-135.
* **Discrepancy Description**: L26 gives "1280×800 and 375×667"; L135 gives "1280 and 375 px". The full definition also comes after the ACs that use it.
* **Rationale & Recommendation**: Keep one definition, placed before Acceptance criteria.

### N2. Section order departs from the standard's flow - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** L5-183.
* **Discrepancy Description**:
  - Destination comes before Problem Statement.
  - User stories come after the ACs they motivate.
  - Non-goals sit about 170 lines away from the goals.
* **Rationale & Recommendation**: Problem → Goals/Non-goals → Architecture → Alternatives → Risks → Stories → Journeys → Seams → ACs → NFRs → Decisions → Notes.

### N3. Heading case is inconsistent - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** L8.
* **Discrepancy Description**: "Problem Statement" is title case; every other heading is sentence case.
* **Rationale & Recommendation**: Use sentence case throughout.

### N4. The validation table is nested under Acceptance criteria - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** L113-118.
* **Discrepancy Description**: The V-n rows use a different schema (no Journey column) and a different id series from the AC tables.
* **Rationale & Recommendation**: Promote it to its own H2, or add a Journey column (V-1→J-1, V-2→J-2, V-3→J-3).

### N5. User stories are not traceable - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** L137-157.
* **Discrepancy Description**: Stories 1-20 carry no ids and no AC or journey references.
* **Rationale & Recommendation**: Add US-n ids and a "Covered by" reference to each.

### N6. The Journeys table and the diff vocabulary are inconsistent - Severity: Nit
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** L14-23; AC-44 (L104).
* **Discrepancy Description**:
  - No device is given for J-4 or J-6.
  - "Optimal steps" counts are given but the steps are never listed.
  - J-6 omits "removed".
  - "Defeaters opened and closed" does not use the glossary statuses.
* **Rationale & Recommendation**:
  - Fill in the devices and list the steps.
  - Use "defeaters added, removed, and changed in status (from → to)" and align J-6 with it.

### N7. The auth test-fixture wording differs from ADR 0012 and the plan - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** L173; plan L44-45.
* **Discrepancy Description**: Tests mint their own ES256 keys and serve a stand-in JWKS. The papyrus-home stand-in is used only for the AC-43 redirect.
* **Rationale & Recommendation**: Say which stand-in serves which purpose.

### N8. A placeholder and a process log are left in the normative spec - Severity: Nit
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** L3 ("Tracker parent: (linked once published)"); L183-184 "Spec review".
* **Discrepancy Description**: L3 is an unresolved placeholder, and L183-184 is review history inside the specification.
* **Rationale & Recommendation**: Fill or drop the placeholder, and move the review history to the review record.

### N9. The AC-41 "Verified by" cell is overloaded - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** L101.
* **Discrepancy Description**: One cell holds three verification modes plus a stage-12 deferral.
* **Rationale & Recommendation**: Move the live-site check to a V-n row.

### N10. The VRU risk-transfer defeater is missing from the glossary - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** AC-27 (L79); CONTEXT.md L170-176.
* **Discrepancy Description**: CONTEXT.md defines only two of the three named defeaters.
* **Rationale & Recommendation**: Add a "VRU risk-transfer defeater" entry.

### N11. "Latest" vs "last" release, and the draft definition - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** L6, L32, L41, L45, L105.
* **Discrepancy Description**:
  - Both "latest" and "last" release are used.
  - "The draft is main compared with the latest release tag" conflates the draft with the diff.
* **Rationale & Recommendation**: Pick one term. Write "The draft is the case built from main; the draft view diffs it against the latest release tag."

### N12. Input-file and case-file names drift - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** L30, L45, L68, L77, L79, L133, L160, L161.
* **Discrepancy Description**:
  - Inputs file: "inputs file", "sourced input file", "sourced-inputs file", "sourced inputs".
  - Case file: "case file", "case YAML", "case source file", `case.yaml`.
* **Rationale & Recommendation**: Name each once with its path, then reuse that name.

### N13. Undefined symbols - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** L28 (μ, τ), L66 (k, m, Φ).
* **Discrepancy Description**: The symbols are used without definitions.
* **Rationale & Recommendation**: Define them inline, or link ADR 0005/0013 at first use.

### N14. AC-15 does not say which spread it uses - Severity: Nit
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** AC-15 (L63).
* **Discrepancy Description**: The 15% median bound only makes sense at spread 0, because benchmark uncertainty limits recovery at any exposure.
* **Rationale & Recommendation**: State the spread, and say "relative error ≤ 15%".

### N15. AC-12 does not classify the VRU shares - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-12 (L60), AC-19 (L67).
* **Discrepancy Description**: The shares are computed by the build, so they are neither raw inputs nor model outputs.
* **Rationale & Recommendation**: Say which traceability rule covers them.

### N16. The AC-20 "Waymo hub CSV" detection rule is undefined - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-20 (L68).
* **Discrepancy Description**: The spec does not say whether a hub CSV is detected by filename, header signature or hash.
* **Rationale & Recommendation**: State the rule.

### N17. AC-30 omits P(RR > 1) - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-30 (L86).
* **Discrepancy Description**: P(RR > 1) decides `defeated`, but guests are not shown it.
* **Rationale & Recommendation**: Add it, and replace "miles needed when unsupported" with "the AC-18 result".

### N18. Content checks are phrased as system behaviour, and "shipped case" is undefined - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-6, AC-8, AC-23 (L50, L52, L75).
* **Discrepancy Description**:
  - In AC-6, gsn2x does the reporting, not "THE SYSTEM".
  - In AC-8, the case file marks leaves undeveloped.
  - AC-23 says "THE SYSTEM SHALL contain" where it means the snapshot.
  - "Shipped case" is undefined.
* **Rationale & Recommendation**: Rephrase each, and define "shipped case" as `case.yaml` at the release tag.

### N19. AC-35 tab order conflicts with the ARIA tree pattern - Severity: Nit
* **Reviewer Lens:** `egm-style`, `egm-design`
* **Affected Scope:** AC-35 (L91).
* **Discrepancy Description**:
  - "The page" is unspecified.
  - A tab stop on every node conflicts with the APG tree pattern (one tab stop plus arrow keys) and is heavy for a tree of about 40 nodes.
* **Rationale & Recommendation**: Name the page(s), and use a roving tabindex.

### N20. Some journey mappings and clauses do not fit - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** AC-37 (L97), AC-41 (L101), AC-46 (L106).
* **Discrepancy Description**:
  - AC-37 (a signed-in non-owner) maps to J-7, whose persona is a guest.
  - AC-41 assumes guest pages show the run id, but no viewer AC requires it.
  - AC-46's "no API secret" clause adds nothing testable beyond gitleaks.
* **Rationale & Recommendation**: Fix the AC-37 mapping, add a run-id display AC, and drop or sharpen AC-46's clause.

### N21. Uncalibrated wording and untested claims - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** L9, L128, L157, L180-181.
* **Discrepancy Description**:
  - "real expertise" (L9) is subjective.
  - "never breaks" (L157) is an absolute claim.
  - "Safari (incl. iOS)" is covered only by Playwright webkit, and the 1440 px width is never tested (L128).
  - The L180-181 statements have no AC or V-check.
* **Rationale & Recommendation**: Drop "real"; change L157 to "stays up when the box is down"; calibrate the L128 targets to what is tested; add a check for L180-181 or move them to Risks.

### N22. Failure paths have no ACs - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Owner control panel ACs (L93-106).
* **Discrepancy Description**: Failed or timed-out runs, the 429 queue-full response and `site rollback` exist only as plan tests or runbook items.
* **Rationale & Recommendation**: Add an AC for each, or note that they are plan-level only.

### N23. Plan-level security risks that affect the spec's ASVS L2 target (outside the target file) - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** plan L89, L93-94; spec NFR Security (L125).
* **Discrepancy Description**:
  - A strict no-inline-script CSP conflicts with the inline bootstrap scripts that Next.js static export emits.
  - If the Cloudflare token is in the environment of the whole publish job, `next build` and its npm dependencies can read it.
* **Rationale & Recommendation**: Verify CSP hashes in the walking skeleton, and pass the token only to the `wrangler deploy` step.
