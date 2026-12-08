# Acceptance by posterior P(RR < 1) ≥ 0.95 under a hierarchical model

Each rate-ratio claim (one city × one outcome level) is supported when the posterior P(RR < 1) is at least 0.95, and the result still holds when the benchmark spread is 0%, 20% and 40%. The model is hierarchical. City log rate ratios are drawn from Normal(μ, τ), with μ ~ N(0, 1) and τ ~ half-normal(0.5). Fleet crash counts are Poisson in rider-only miles. Each human benchmark is lognormal around the Scanlon et al. (2024) value with the stated spread. The thresholds and priors are context elements of the case, and the owner can change them in the control panel.

Why: partial pooling borrows strength across cities for sparse outcomes (there are only 2 serious-injury-or-worse events), yet each city remains its own claim, as UL 4600 requires for SPIs per ODD subset. Pooling the cities into one rate can hide a failing city (Simpson's paradox). Treating the benchmark as uncertain answers the most common probe: "how good is your human baseline?"

Considered options: a frequentist upper bound alone (Kusano et al. 2025 style), a required improvement margin (RR < 0.8), and a pooled mileage-weighted ratio.
