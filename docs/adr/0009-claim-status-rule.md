# Claim status rule: three values, defeated > unsupported > supported

A rate-ratio claim is `supported` when P(RR < 1) is at least the threshold at every benchmark spread in the sensitivity set. It is `defeated` when P(RR > 1) is at least the threshold at any spread, which means the evidence shows the fleet is worse than humans. Otherwise it is `unsupported`. Any `open` defeater targeting a claim, its strategy, or evidence that supports it caps that claim at `unsupported`. `eliminated` and `residual` defeaters do not, because a residual defeater has been consciously accepted with a recorded rationale. Undeveloped claims and undeveloped strategies are `unsupported`, and so is a claim with an empty support set. A non-rate-ratio leaf claim is `supported` if it links at least one evidence element and no open defeater caps it. Strategies and evidence have no status of their own. Every support is required, so a parent claim is `defeated` if any supporting claim is defeated, otherwise `unsupported` if any is unsupported, otherwise `supported`.

Why: Assurance 2.0 propagates three values and treats unresolved doubt as "not supported", not as "false" (research/04). An open doubt is not proof that a claim is false, so only contrary evidence defeats a claim.

Consequence: the top claim stays `unsupported` while any branch is undeveloped. This is deliberate and is stated on the home page (spec AC-28).

Considered options: two-valued status (supported or not), which hides the difference between a doubt and contrary evidence; and treating open defeaters as defeating, which overstates doubt.

Amendment (stage 05, operator): "at least the threshold" means P − 2·MCSE ≥ threshold (and for `defeated`, P(RR>1) − 2·MCSE ≥ threshold). Within 2·MCSE the claim is `unsupported` and is labelled "too close to call at this run size" (`docs/model-spec.md`).

Status: accepted by the operator, 2026-12-08.
