# T054 review sheet: case text, acceptance criterion and defeaters

Status: awaiting the operator. Nothing below is approved until the operator fills in each "Operator decision" line. Reference this file on issue #10 before merge.

Source of wording: spec FR-007 to FR-010, FR-027, FR-052, ADR 0002, 0009, challenge.md T4, T10. Every claim id here is in `case.yaml`; defeaters are in `defeaters.yaml`. No numbers appear in claim text: figures come from `data/inputs.yaml` and the run.

## Claims and other elements

### G-top (Claim)

- Text: The fleet is acceptably safe in its operational design domain (ODD).
- Operator decision: 

### S-top (Strategy)

- Text: Argue over four kinds of risk, one branch each.
- CAE block type: decomposition
- Operator decision: 

### C-scope (Context)

- Text: Scope: illustrative case on public data, not any company's safety case. The fleet is hypothetical; public Waymo rider-only data is used as evidence only. ODD: rider-only driving on surface streets in Phoenix, San Francisco and Los Angeles, as covered by the cited sources.
- Operator decision: 

### G-arch (Claim)

- Text: Architectural hazards of the fleet are identified and controlled.
- Undeveloped: yes
- Note: Undeveloped by design. Intended method: STPA, with ISO 21448 clauses 6 to 9. A developed STPA slice is deferred.
- Operator decision: 

### G-behav (Claim)

- Text: Behavioral hazards of the fleet's driving are identified and controlled.
- Undeveloped: yes
- Note: Undeveloped by design. Intended method: STPA, with ISO 21448 clauses 6 to 9. A developed STPA slice is deferred.
- Operator decision: 

### G-inservice (Claim)

- Text: In service, the fleet's collision risk is below the human benchmark, in each city and for each outcome level.
- Operator decision: 

### C-criterion (Acceptance criterion, Context on G-inservice)

- Text: Acceptance criterion: for each city and outcome, the posterior probability that the fleet's crash rate is below the human benchmark rate (rate ratio below one) is at least the acceptance threshold, allowing two Monte Carlo standard errors, at every benchmark spread in the sensitivity set. The threshold and the spreads are run parameters, shown with each run.
- No digits in this text by design (FR-062): the threshold and spreads render from `meta.params`, never from case text; a test enforces it.
- Operator decision: 

### S-inservice (Strategy)

- Text: Argue over each city and outcome level separately; cities are not pooled.
- CAE block type: decomposition
- Operator decision: 

### G-monitor (Claim)

- Text: The fleet's in-service safety is monitored continuously against safety performance indicators (SPIs).
- Operator decision: 

### S-monitor (Strategy)

- Text: Argue over a lagging SPI and a leading SPI, each with a threshold.
- CAE block type: decomposition
- Undeveloped: yes
- Operator decision: 

### C-spi-lagging (Context)

- Text: Lagging SPI: the injury crash rate against the human benchmark. Threshold: the in-service acceptance criterion (rate ratio below one at the acceptance threshold).
- Note: current value: see the in-service branch evidence, Sn-phx-any, Sn-phx-airbag, Sn-phx-serious, Sn-sf-any, Sn-sf-airbag, Sn-sf-serious, Sn-la-any, Sn-la-airbag, Sn-la-serious
- Operator decision: 

### C-spi-leading (Context)

- Text: Leading SPI: the surrogate-conflict rate. Threshold: not set yet; to be set when the road digital twin supplies a baseline.
- FLAG: the threshold is "not set yet" (FR-010 gap); no number is invented.
- Note: pending: road-digital-twin
- Operator decision: 

### G-phx-any (Claim)

- Text: In Phoenix, the fleet's rate of any-injury crashes is below the human benchmark rate.
- Model cell: phoenix x any_injury
- Operator decision: 

### G-phx-airbag (Claim)

- Text: In Phoenix, the fleet's rate of airbag-deployment crashes is below the human benchmark rate.
- Model cell: phoenix x airbag
- Operator decision: 

### G-phx-serious (Claim)

- Text: In Phoenix, the fleet's rate of serious-injury-or-worse crashes is below the human benchmark rate.
- Model cell: phoenix x serious
- Operator decision: 

### G-sf-any (Claim)

- Text: In San Francisco, the fleet's rate of any-injury crashes is below the human benchmark rate.
- Model cell: san_francisco x any_injury
- Operator decision: 

### G-sf-airbag (Claim)

- Text: In San Francisco, the fleet's rate of airbag-deployment crashes is below the human benchmark rate.
- Model cell: san_francisco x airbag
- Operator decision: 

### G-sf-serious (Claim)

- Text: In San Francisco, the fleet's rate of serious-injury-or-worse crashes is below the human benchmark rate.
- Model cell: san_francisco x serious
- Operator decision: 

### G-la-any (Claim)

- Text: In Los Angeles, the fleet's rate of any-injury crashes is below the human benchmark rate.
- Model cell: los_angeles x any_injury
- Operator decision: 

### G-la-airbag (Claim)

- Text: In Los Angeles, the fleet's rate of airbag-deployment crashes is below the human benchmark rate.
- Model cell: los_angeles x airbag
- Operator decision: 

### G-la-serious (Claim)

- Text: In Los Angeles, the fleet's rate of serious-injury-or-worse crashes is below the human benchmark rate.
- Model cell: los_angeles x serious
- Operator decision: 

## Evidence elements (nine, one per rate-ratio claim)

Same wording pattern for all nine: fleet crash count and rider-only miles for the city, with the human benchmark rate for the outcome, from Kusano et al. 2025 (arXiv 2505.01515, Tables 3 and 4). Example `Sn-phx-any`:

> Fleet crash count and rider-only miles for Phoenix, with the human benchmark rate for any-injury crashes, from Kusano et al. 2025 (arXiv 2505.01515, Tables 3 and 4). The posterior for this claim comes from the model run.

- Operator decision: 

Nine evidence elements: Sn-phx-any (Phoenix, any_injury), Sn-phx-airbag (Phoenix, airbag), Sn-phx-serious (Phoenix, serious), Sn-sf-any (San Francisco, any_injury), Sn-sf-airbag (San Francisco, airbag), Sn-sf-serious (San Francisco, serious), Sn-la-any (Los Angeles, any_injury), Sn-la-airbag (Los Angeles, airbag), Sn-la-serious (Los Angeles, serious).

## Defeaters

### D-benchmark-like-for-like

- Type: undercutting
- Target: S-inservice
- Status: residual
- Reason: The human benchmark may not match the fleet's exposure: the same roads, times, vehicle types and reporting thresholds (Koopman and Widen's like-for-like baseline). The dynamic-adjusted benchmark of Kusano et al. 2025 Table 4 narrows the gap, and the benchmark spread set and the Scanlon et al. 2024 static benchmark test the sensitivity, but a full match is not shown. Accepted as a residual doubt.
- Operator decision: 

### D-vru-risk-transfer

- Type: rebutting
- Target: G-inservice
- Status: residual
- Reason: A lower total crash rate could hide a shift in the crash mix toward vulnerable road users (pedestrians, cyclists, motorcyclists). No public per-city human VRU share exists, so the evidence is the Waymo safety hub's all-locations counts and the fleet's per-city VRU share from the NHTSA SGO reports. The per-city comparison stays a recorded gap (operator, 2026-12-08).
- Operator decision: 

### D-negligent-driving

- Type: rebutting
- Target: G-behav
- Status: open
- Reason: A fleet that is safer on average may still drive in ways a careful human driver would be blamed for. The behavioral branch that would address this is undeveloped, so the doubt is not answered.
- FLAG: the reason is the author's own phrasing; no spec text gives it (CONTEXT.md defines the term only).
- Operator decision: 

## Wording choices (same list as PR #60)

Settled by spec (confirm only):

1. Top claim wording: settled by ADR 0002 and CONTEXT.md.
3. G-arch and G-behav undeveloped claims, monitoring strategy undeveloped: settled by FR-008 and FR-010.
6. D-vru-risk-transfer status `residual`: settled by FR-018.
9. Scope context, fleet hypothetical, Waymo as evidence only: settled by ADR 0001 and CONTEXT.md.
10. Evidence per rate-ratio claim citing Kusano 2025 Tables 3 and 4: settled by challenge T10.

Open for the operator:

2. Branch claim texts (G-arch, G-behav, G-inservice, G-monitor): my plain wording; the spec gives none.
4. Acceptance criterion wording, including "allowing two Monte Carlo standard errors".
5. D-benchmark-like-for-like status `residual`.
7. D-negligent-driving status `open`.
8. SPIs: lagging threshold = the in-service criterion, linked through `x-note` naming the nine evidence ids; leading threshold "not set yet" (FR-010 gap).
