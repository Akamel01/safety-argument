# Miles needed uses a per-claim closed-form approximation, not the hierarchical model

The question "how many more rider-only miles until this claim meets its criterion?" is answered per claim, with a deterministic approximation. Suppose Δm extra miles are driven at the observed rate r̂ = k/m. The fleet rate's posterior is then Gamma(0.5 + k + r̂Δm, m + Δm), the Jeffreys prior. The benchmark is lognormal(ln b, σ) with σ = ln(1 + spread). P(RR < 1) is computed by one-dimensional quadrature, and Δm is found by bisection on log Δm to 1% relative tolerance, at the largest spread in the set. The answer is "not attainable" when r̂ ≥ b, or when even an exactly known fleet rate fails the criterion: Φ(−ln(r̂/b)/σ) < threshold.

Why: re-running the hierarchical sampler inside a search would be slow and noisy. A closed form is reproducible and can be explained on a whiteboard, which matches the RAND "miles needed" framing interviewers know. It ignores partial pooling, and the hierarchical posterior can differ from it in either direction, so the result is labelled a planning estimate.

Status: proposed 2026-12-08. The operator reviews it as the owner of the statistics.
