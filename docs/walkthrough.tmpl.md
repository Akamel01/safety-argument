# Walkthrough

For the owner. Each section gives why a node is in the case and the questions an interviewer is likely to ask. Every figure is filled in from the snapshot at build time; none is typed here. This text states no standard's wording.

Run {{ meta.run_id }}, release {{ meta.release }}, built {{ meta.built_at }}.

### G-top
**Rationale:** The top claim is acceptable safety in the stated operational design domain. It is deliberately thin: it says nothing the four branches below do not carry, and it is scoped by C-scope to a hypothetical fleet on public data. It reads status {{ claims.G-top.status }} in this build.
**Probe:** Why is "acceptably safe" defensible when only one of the four branches is developed?
**Probe:** Whose case is this, and what does the scope context rule out?

### S-top
**Rationale:** The strategy splits the risk into architectural, behavioral, in-service and monitoring kinds, one branch each. Only the in-service branch has evidence; the others are marked undeveloped on purpose, and the status panel shows them that way rather than hiding them.
**Probe:** Is the split of four kinds complete, and who decides?
**Probe:** What does an undeveloped branch do to the top claim's status?

### G-inservice
**Rationale:** The in-service claim says the fleet's collision rate is below the human benchmark, per city and per outcome level. The criterion is the posterior probability that the rate ratio is below one, at least {{ meta.params.threshold }} after allowing two Monte Carlo standard errors, at every benchmark spread in the sensitivity set. It reads status {{ claims.G-inservice.status }} in this build.
**Probe:** Why a posterior probability threshold rather than a point estimate of the ratio?
**Probe:** Why is the rate-ratio threshold one, and what would a different value change?

### S-inservice
**Rationale:** Each city and outcome is its own claim; there is no pooled cross-city rate, which could let a strong city hide a weak one. The model partially pools the cities' log rate ratios (the hierarchical-model ADR), which borrows strength across cities for sparse outcomes.
**Probe:** How far does partial pooling pull a city toward the others, and could it flatter a weak one?
**Probe:** Why are the benchmark spreads part of the argument and not a footnote?

### G-monitor
**Rationale:** The monitoring claim is that in-service safety is watched against safety performance indicators. The lagging indicator reuses the in-service criterion; the leading indicator has no threshold yet, and the strategy under it is undeveloped. It reads status {{ claims.G-monitor.status }} in this build.
**Probe:** What would the leading indicator be, and why is its threshold not set?
**Probe:** How does the lagging indicator relate to the evidence in the in-service branch?

### G-phx-any
**Rationale:** In Phoenix, the fleet's any-injury crash rate against the human benchmark. This is the broadest outcome, so the most events and the tightest estimate. The fleet had {{ claims.G-phx-any.leaf.events.value }} events in {{ claims.G-phx-any.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-phx-any.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-phx-any.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-phx-any.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-phx-any.status }}.
**Source:** events and miles: {{ claims.G-phx-any.leaf.events.source.cite }}, {{ claims.G-phx-any.leaf.events.source.locator }}; benchmark: {{ claims.G-phx-any.leaf.benchmark.source.cite }}, {{ claims.G-phx-any.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-phx-any.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-phx-airbag
**Rationale:** In Phoenix, the fleet's airbag-deployment crash rate against the human benchmark. This is a mid-severity outcome with fewer events, so a wider interval. The fleet had {{ claims.G-phx-airbag.leaf.events.value }} events in {{ claims.G-phx-airbag.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-phx-airbag.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-phx-airbag.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-phx-airbag.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-phx-airbag.status }}.
**Source:** events and miles: {{ claims.G-phx-airbag.leaf.events.source.cite }}, {{ claims.G-phx-airbag.leaf.events.source.locator }}; benchmark: {{ claims.G-phx-airbag.leaf.benchmark.source.cite }}, {{ claims.G-phx-airbag.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-phx-airbag.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-phx-serious
**Rationale:** In Phoenix, the fleet's serious-injury-or-worse crash rate against the human benchmark. This is the rarest outcome, so the estimate leans on the prior, the benchmark and the other cities through the partial pooling. The fleet had {{ claims.G-phx-serious.leaf.events.value }} events in {{ claims.G-phx-serious.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-phx-serious.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-phx-serious.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-phx-serious.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-phx-serious.status }}.
**Source:** events and miles: {{ claims.G-phx-serious.leaf.events.source.cite }}, {{ claims.G-phx-serious.leaf.events.source.locator }}; benchmark: {{ claims.G-phx-serious.leaf.benchmark.source.cite }}, {{ claims.G-phx-serious.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-phx-serious.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-sf-any
**Rationale:** In San Francisco, the fleet's any-injury crash rate against the human benchmark. This is the broadest outcome, so the most events and the tightest estimate. The fleet had {{ claims.G-sf-any.leaf.events.value }} events in {{ claims.G-sf-any.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-sf-any.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-sf-any.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-sf-any.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-sf-any.status }}.
**Source:** events and miles: {{ claims.G-sf-any.leaf.events.source.cite }}, {{ claims.G-sf-any.leaf.events.source.locator }}; benchmark: {{ claims.G-sf-any.leaf.benchmark.source.cite }}, {{ claims.G-sf-any.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-sf-any.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-sf-airbag
**Rationale:** In San Francisco, the fleet's airbag-deployment crash rate against the human benchmark. This is a mid-severity outcome with fewer events, so a wider interval. The fleet had {{ claims.G-sf-airbag.leaf.events.value }} events in {{ claims.G-sf-airbag.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-sf-airbag.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-sf-airbag.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-sf-airbag.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-sf-airbag.status }}.
**Source:** events and miles: {{ claims.G-sf-airbag.leaf.events.source.cite }}, {{ claims.G-sf-airbag.leaf.events.source.locator }}; benchmark: {{ claims.G-sf-airbag.leaf.benchmark.source.cite }}, {{ claims.G-sf-airbag.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-sf-airbag.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-sf-serious
**Rationale:** In San Francisco, the fleet's serious-injury-or-worse crash rate against the human benchmark. This is the rarest outcome, so the estimate leans on the prior, the benchmark and the other cities through the partial pooling. The fleet had {{ claims.G-sf-serious.leaf.events.value }} events in {{ claims.G-sf-serious.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-sf-serious.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-sf-serious.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-sf-serious.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-sf-serious.status }}.
**Source:** events and miles: {{ claims.G-sf-serious.leaf.events.source.cite }}, {{ claims.G-sf-serious.leaf.events.source.locator }}; benchmark: {{ claims.G-sf-serious.leaf.benchmark.source.cite }}, {{ claims.G-sf-serious.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-sf-serious.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-la-any
**Rationale:** In Los Angeles, the fleet's any-injury crash rate against the human benchmark. This is the broadest outcome, so the most events and the tightest estimate. The fleet had {{ claims.G-la-any.leaf.events.value }} events in {{ claims.G-la-any.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-la-any.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-la-any.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-la-any.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-la-any.status }}.
**Source:** events and miles: {{ claims.G-la-any.leaf.events.source.cite }}, {{ claims.G-la-any.leaf.events.source.locator }}; benchmark: {{ claims.G-la-any.leaf.benchmark.source.cite }}, {{ claims.G-la-any.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-la-any.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-la-airbag
**Rationale:** In Los Angeles, the fleet's airbag-deployment crash rate against the human benchmark. This is a mid-severity outcome with fewer events, so a wider interval. The fleet had {{ claims.G-la-airbag.leaf.events.value }} events in {{ claims.G-la-airbag.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-la-airbag.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-la-airbag.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-la-airbag.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-la-airbag.status }}.
**Source:** events and miles: {{ claims.G-la-airbag.leaf.events.source.cite }}, {{ claims.G-la-airbag.leaf.events.source.locator }}; benchmark: {{ claims.G-la-airbag.leaf.benchmark.source.cite }}, {{ claims.G-la-airbag.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-la-airbag.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### G-la-serious
**Rationale:** In Los Angeles, the fleet's serious-injury-or-worse crash rate against the human benchmark. This is the rarest outcome, so the estimate leans on the prior, the benchmark and the other cities through the partial pooling. The fleet had {{ claims.G-la-serious.leaf.events.value }} events in {{ claims.G-la-serious.leaf.miles.value:g }} million rider-only miles, against a benchmark of {{ claims.G-la-serious.leaf.benchmark.value:g }} per million miles. The posterior probability that the rate ratio is below one is {{ claims.G-la-serious.leaf.results.0.p_lt1:.3f }} with no spread on the benchmark and {{ claims.G-la-serious.leaf.results.-1.p_lt1:.3f }} at the widest spread. Status: {{ claims.G-la-serious.status }}.
**Source:** events and miles: {{ claims.G-la-serious.leaf.events.source.cite }}, {{ claims.G-la-serious.leaf.events.source.locator }}; benchmark: {{ claims.G-la-serious.leaf.benchmark.source.cite }}, {{ claims.G-la-serious.leaf.benchmark.source.locator }}; posterior: run {{ claims.G-la-serious.leaf.results.-1.run_id }}.
**Probe:** Where do the event count, miles and benchmark come from, and can I check them?
**Probe:** What happens to this claim if the benchmark is wider than the dynamic-adjusted one?

### D-benchmark-like-for-like
**Rationale:** The doubt is that the human benchmark may not match the fleet's roads, times and reporting thresholds. It undercuts the strategy, not any one claim. The spread set and a static benchmark test the sensitivity but do not close the gap, so it is accepted as a residual doubt, with its reason in the ledger. Status: {{ ledger.D-benchmark-like-for-like.status }}.
**Probe:** Why is this residual and not open?
**Probe:** What evidence would remove it?

### D-vru-risk-transfer
**Rationale:** A lower total crash rate could hide a shift toward vulnerable road users. No public per-city human share exists, so the case shows the fleet's per-city share and the hub's all-locations counts, and records the per-city comparison as a gap. Status: {{ ledger.D-vru-risk-transfer.status }}.
**Source:** {{ vru.hub.fleet.source.cite }}, {{ vru.hub.fleet.source.locator }}.
**Probe:** Why can the case not compare the vulnerable-road-user share per city?
**Probe:** What does the all-locations comparison show and not show?

### D-negligent-driving
**Rationale:** A fleet that is safer on average may still drive in ways a careful human would be blamed for. The behavioral branch that would answer this is undeveloped, so the doubt stays open and holds that branch at unsupported. Status: {{ ledger.D-negligent-driving.status }}.
**Probe:** Why is this open and not residual?
**Probe:** What would developing the behavioral branch involve?
