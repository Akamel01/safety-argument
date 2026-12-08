# Claim status rule: three values, defeated > unsupported > supported

A rate-ratio claim is `supported` when P(RR < 1) is at least the threshold at every benchmark spread in the sensitivity set. It is `defeated` when P(RR > 1) is at least the threshold at any spread, which means the evidence shows the fleet is worse than humans. Otherwise it is `unsupported`. Any `open` defeater targeting a claim, its strategy, or evidence that supports it caps that claim at `unsupported`. `eliminated` and `residual` defeaters do not, because a residual defeater has been consciously accepted with a recorded rationale. Undeveloped claims are `unsupported`. Every support is required, so a parent claim is `defeated` if any supporting claim is defeated, otherwise `unsupported` if any is unsupported, otherwise `supported`.

Why: Assurance 2.0 propagates three values and treats unresolved doubt as "not supported", not as "false" (research/04). An open doubt is not proof that a claim is false, so only contrary evidence defeats a claim.

Status: proposed 2026-12-08 at stage 03, from the spec review. The operator reviews it as the owner of the argument method.
