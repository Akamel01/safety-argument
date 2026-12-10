# Structured safety argument

An illustrative, machine-readable safety case for a hypothetical robotaxi fleet. It argues that the fleet is acceptably safe in its operational design domain. One branch, collision risk compared with a human-driver benchmark, is developed down to statistical evidence computed from public data. Every other branch is flagged as undeveloped.

## Argument structure (GSN Community Standard v3)

**Safety case**:
A structured argument, supported by a body of evidence, that a system is acceptably safe for a given application in a given environment.
_Avoid_: safety report, VSSA (those are public summaries, not arguments)

**Claim**:
A proposition about the system that the argument asserts to be true. In GSN notation it is drawn as a Goal.
_Avoid_: requirement, objective

**Top claim**:
The single claim at the root of the safety case. Every other claim exists to support it.

**Strategy**:
The reasoning step that explains how a claim is broken into sub-claims, for example "argue over each city in the ODD".
_Avoid_: argument (that word means the whole structure)

**Evidence**:
An artifact that directly supports a claim, such as a dataset, a computed result or a cited publication. In GSN notation it is drawn as a Solution.
_Avoid_: proof, data (data becomes evidence only once a claim cites it)

**Context**:
Information that a claim or strategy is stated within, such as the ODD definition or the acceptance criterion.

**Assumption**:
A statement that is taken as true without being argued for, and is recorded so that it can be challenged.

**Justification**:
A statement of why a strategy or claim is acceptable, for example why per-city decomposition is sound.

**Undeveloped**:
A marker on a claim or strategy that the argument deliberately does not yet support with sub-claims or evidence.
_Avoid_: TODO, missing

**Supported by**:
The relation from a claim or strategy to whatever backs it (sub-claims, a strategy or evidence).

**In context of**:
The relation from a claim or strategy to its context, assumption or justification.

**Well-formed**:
Valid argument structure. Every link obeys the GSN v3 link rules, every claim is supported or marked undeveloped, and no evidence or context is an orphan.

**Orphan**:
An evidence, context, assumption or justification element that no claim or strategy links to.

**CAE view**:
The same argument rendered in Claims–Arguments–Evidence notation, with each strategy tagged by its CAE block type (decomposition, substitution, concretion, calculation, evidence incorporation).

## Confidence

**Defeater**:
A reason to doubt part of the argument. It is recorded against the element it attacks.
_Avoid_: risk, issue, counter-argument

**Rebutting defeater**:
A defeater that attacks a claim directly, by giving a reason to think the claim is false.

**Undermining defeater**:
A defeater that attacks evidence, by giving a reason to doubt that the evidence is valid.

**Undercutting defeater**:
A defeater that attacks an inference, by giving a reason why the premises might hold without the conclusion following.

**Defeater status**:
The state of a defeater: `eliminated` (resolved, with the reason recorded), `open` (not yet addressed) or `residual` (consciously accepted, with a rationale).

**Defeater ledger**:
The list of every defeater in the case, with its type, target, status and reason.

**Baconian confidence**:
For an element or branch, the number of eliminated defeaters out of all identified defeaters, written m|n. It is a count, not a probability.
_Avoid_: confidence score, confidence percentage

**Residual doubt**:
The defeaters on a branch that are still open or accepted as residual. They are always shown as a list, never as a number alone.

**Claim status**:
A three-valued result for each claim: `supported`, `defeated` or `unsupported`. It is computed from the claim's support and from its defeaters.

## Coverage

**Argument coverage**:
The share of leaf claims that have at least one linked evidence element, whatever their status. Undeveloped claims count against it.

**ODD coverage**:
For each cell of the ODD dimension matrix, whether the evidence actually covers it.

**Defeater coverage**:
The share of identified defeaters that are eliminated, measured per branch.

## Domain and evidence

**ODD (operational design domain)**:
The conditions under which the system is designed to operate. Its dimensions follow the ISO 34503 taxonomy: city, road type, time of day, weather, speed band.

**ODD subset**:
One city within the ODD. Phoenix (Maricopa County), San Francisco and Los Angeles are the three subsets.

**Fleet**:
The hypothetical robotaxi fleet the case argues about. Public Waymo figures stand in as its evidence. It is not Waymo's safety case.

**Rider-only miles (RO miles)**:
Miles driven with no human driver on board. This is the exposure for the fleet.

**Human benchmark**:
The crash rate of human drivers for the same outcome level in the same ODD subset, matched to where and when the fleet drives (Kusano et al. 2025, dynamic-adjusted). Scanlon et al. 2024 static county figures are the sensitivity check.
_Avoid_: human baseline (use "benchmark" consistently)

**Outcome level**:
The crash severity class a rate is counted for: any-injury, airbag deployment, or serious injury or worse.

**Rate ratio (RR)**:
The fleet's crash rate divided by the human benchmark rate, for one outcome level in one ODD subset. A value below 1 means fewer crashes than the human benchmark.

**Acceptance criterion**:
The rule that decides whether a rate-ratio claim is supported: the posterior P(RR < 1) minus twice its Monte Carlo error is at least the threshold (default 0.95, owner-editable), at every benchmark spread in the sensitivity set.

**Benchmark spread**:
The stated uncertainty around a human benchmark value, for example 20%. It is modelled as lognormal with σ = ln(1 + spread), so a 40% spread means one standard deviation is a factor of 1.4.

**Hierarchical model**:
The Bayesian model in which each city's log rate ratio is drawn from a shared distribution across cities (partial pooling).

**Miles needed**:
The number of further rider-only miles required for a claim to meet its acceptance criterion if the observed fleet rate continues. It is "not attainable" when the observed fleet rate is not below the benchmark, or when benchmark uncertainty alone keeps the criterion from being met.

**Run**:
One execution of the hierarchical model with a fixed set of parameters and a fixed code version. Each run produces results and the resulting claim statuses.

**Published run**:
The run whose results guests see.

**SPI (safety performance indicator)**:
A metric with a threshold. A violation of the threshold signals that a claim in the case may no longer hold (UL 4600, clause 16).

**Leading SPI**:
An SPI that predicts harm before it happens, such as the surrogate-conflict rate.

**Lagging SPI**:
An SPI that counts harm that has already happened, such as the injury crash rate.

**VRU (vulnerable road user)**:
A pedestrian, cyclist or motorcyclist.

**Risk transfer**:
A shift in the crash mix toward VRUs compared with the human benchmark, even when the total rate is lower.

## People and access

**Guest**:
A visitor with no account. A guest can see the whole argument, methodology, sources, calculations and the published run, read-only.

**Owner**:
The single signed-in person, the operator, using their Papyrus account. The owner can use the control panel.

**Control panel**:
The owner-only area for changing model parameters, starting runs and publishing a run.

**Draft**:
The case as built from the main branch, shown to the owner with a diff against the last release.

**Release**:
A git tag of the case: its structure, text and defeaters. Guests see the latest release rendered with the published run.

## Named defeaters

**Like-for-like defeater**:
The doubt that the human benchmark matches the fleet's exposure: the same roads, times, vehicle types and reporting thresholds. Koopman & Widen's "like-for-like baseline".

**Negligent-driving defeater**:
The doubt that the fleet, even if it is safer on average, still drives in ways a careful human driver would be blamed for.

## Access

| Role | Public pages and snapshot | Runs (create, read) | Publish a run | Draft view |
|---|---|---|---|---|
| Guest | read | no | no | no |
| Signed-in Papyrus user who is not the owner | read | no | no | no |
| Owner | read | yes | yes | read |
