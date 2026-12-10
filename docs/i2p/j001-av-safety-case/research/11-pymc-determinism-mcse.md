# 11. PyMC determinism, MCSE of tail probabilities, non-centered Poisson hierarchy

## Question
1. With PyMC 5.x `pm.sample(random_seed=..., chains=4, cores=1)`, are draws bit-for-bit reproducible (same machine/versions; across machines/BLAS/CPU; with cores>1; known issues)?
2. How to estimate the Monte Carlo standard error (MCSE) of a tail probability such as P(RR<1) from MCMC draws, and what minimum ESS to require?
3. Recommended non-centered parameterization for a hierarchical Poisson rate model with 3 groups; typical half-normal tau divergence issues.

## Answer

### 1. Reproducibility
- PyMC documents no bit-for-bit guarantee. The `pm.sample` docs say only that `random_seed` is "Random seed(s) used by the sampling steps" and that each step gets its own generator, independent of other steppers and chains. They state nothing on cross-run, cross-machine or cross-version identity.
- Code reading (not docs): in `pymc/sampling/mcmc.py` the master seed is turned into per-chain generators with `get_random_generator(random_seed).spawn(chains)` and per-chain integer seeds (`random_seed_list`). Per-chain streams therefore do not depend on `cores`, so cores=1 vs cores>1 should give the same draws on one machine and environment. This is an inference from source, not a documented guarantee. Test it once in our environment (hash the draws for cores=1 vs cores=4).
- Same machine, same Python/PyMC/PyTensor/NumPy versions, same call sequence: expected reproducible. NumPy only promises `Generator` streams "on the same build of numpy, in the same environment, on the same machine", and explicitly allows stream changes between feature releases.
- Across machines, BLAS or CPU: no guarantee anywhere in the primary sources. NumPy's guarantee is machine-scoped. Floating-point reductions in BLAS and compiled PyTensor C code can differ by ulps, and NUTS amplifies tiny differences into different trajectories. Treat cross-machine draws as statistically, not bitwise, equal.
- Known issue (PyMC #5785): model RNG state is set once at creation and not re-seeded, so calling `pm.draw` or `sample_prior_predictive` before `pm.sample` changes the results. Prior/posterior-predictive order matters.
- I found no PyMC issue or doc that states a cross-platform bitwise guarantee. Absence of evidence, not evidence of impossibility.

### 2. MCSE of P(RR<1)
- Define the indicator I_s = 1[RR_s < 1]. Then P(RR<1) is the mean of I, and its MCSE is sqrt(p(1-p)/ESS_I), where ESS_I is the ESS of the indicator series (Vehtari et al. 2021, Section 3.2 and Section 4.3: "the effective sample size for the quantile estimate is the same as for the corresponding cumulative probability", via E[I(theta <= quantile)]).
- ArviZ: compute `az.mcse(indicator_dataarray, method="mean")` and `az.ess(indicator_dataarray, method="mean")` on the 0/1 indicator (chain, draw) array. ArviZ `mcse` supports `mean`, `sd`, `median`, `quantile`. Its quantile ESS (`_ess_quantile`) is literally the ESS of the split-chain indicator `ary <= quantile`, and `_mcse_quantile` uses a Beta-distribution interval around that ESS (the Vehtari 2021 Section 4.4 algorithm). Quantile MCSE is on the RR scale, not the probability scale. For a probability, use the indicator mean.
- Rank-normalized split R-hat (Section 4) must be below 1.01. Bulk-ESS and tail-ESS (min of the ESS at the 5% and 95% quantiles) each should exceed 400 (Section 2: "rank-normalized ESS is greater than 400"; at least four chains).
- 400 is a stability floor for the diagnostics, not an accuracy target for a decision probability. The paper says "interpreting whether MCSE ... is small enough requires domain expertise". Pick ESS_I so that the MCSE is a small fraction of the margin to the decision threshold. Example: p=0.05, ESS_I=4000 gives MCSE about 0.0034. Tail probabilities near 0 or 1 need more draws because ESS_I is often well below the draw count; check it directly.
- Caveat: ESS of a rare-event indicator is noisy. Report p, MCSE, ESS_I and the number of draws with RR<1 together.

### 3. Non-centered hierarchical Poisson, 3 groups
- Stan User's Guide, "Reparameterizing Hierarchical Models": non-centered (raw ~ N(0,1); theta = mu + sigma*raw) is preferable "when the group-level effects do not constrain the hierarchical distribution tightly", explicitly including few groups; the centered form is better with lots of data per group. With very little data the non-centered form may be needed for convergence.
- Poisson sketch (PyMC):
  ```python
  mu = pm.Normal("mu", 0, 1)
  tau = pm.HalfNormal("tau", s)            # s chosen on log-rate scale
  z = pm.Normal("z", 0, 1, shape=3)
  log_lam = mu + tau * z
  y = pm.Poisson("y", mu=exposure * pm.math.exp(log_lam), observed=counts)
  ```
  Use a log link and an exposure offset. Do not put a non-negative prior directly on the rate scale.
- With 3 groups tau is barely identified. The posterior piles mass near tau=0 (funnel neck). Expect divergences mainly in the centered form. With the non-centered form, the main residual risk is prior sensitivity: the half-normal scale s drives the shrinkage, so run a sensitivity check. Check divergences and R-hat for tau and mu explicitly, and raise `target_accept` (0.95 to 0.99) if any remain.
- The Vehtari et al. paper (Section 2) names hierarchical funnels as the case where chains behave differently near the narrow part, so use between-chain ESS and R-hat on tau.
- I could not retrieve the PyMC example notebook text ("Diagnosing Biased Inference with Divergences") in this session. Its advice (centered Eight Schools shows divergences and biased log tau; fix is non-centered or higher target_accept) is taken from search-snippet summaries only, and the Stan guide above is the verified source.

## Sources
- PyMC `pm.sample` API (params `random_seed`, `cores`, `chains`): https://www.pymc.io/projects/docs/en/stable/api/generated/pymc.sample.html
- PyMC source, seed spawning per chain (`get_random_generator(...).spawn(chains)`, `_get_seeds_per_chain`): https://github.com/pymc-devs/pymc/blob/main/pymc/sampling/mcmc.py
- PyMC issue #5785 (RNG state order dependence): https://github.com/pymc-devs/pymc/issues/5785
- NumPy random compatibility policy ("same build ... same machine"; Generator stream may change): https://numpy.org/doc/stable/reference/random/compatibility.html
- Vehtari, Gelman, Simpson, Carpenter, Bürkner (2021), Rank-normalization, folding, and localization (Bayesian Analysis), arXiv:1903.08008: Section 2 "Recommendations for practice" (R-hat < 1.01, at least four chains, ESS > 400); Section 3.2 (ESS); Section 4.3 (quantile/probability ESS, tail-ESS); Section 4.4 (MCSE of quantiles): https://arxiv.org/abs/1903.08008
- ArviZ `mcse` / `ess` (v0.20.0 source, `_mcse_quantile`, `_ess_quantile`; docs: https://python.arviz.org/en/stable/api/generated/arviz.mcse.html): https://github.com/arviz-devs/arviz/blob/v0.20.0/arviz/stats/diagnostics.py
- Stan User's Guide, Efficiency Tuning, "Reparameterizing Hierarchical Models" (Neal's funnel; centered vs non-centered; when to use): https://mc-stan.org/docs/stan-users-guide/efficiency-tuning.html

## Confidence
- Seed-per-chain independent of cores (source reading): medium-high. Not a documented guarantee.
- Same-machine bitwise reproducibility: medium (expected, not promised by PyMC).
- Cross-machine bitwise reproducibility: high that it is NOT guaranteed; low on how often it fails in practice.
- MCSE via indicator mean and ESS thresholds: high (paper plus ArviZ code). The exact `az.mcse(method="mean")` formula (sd/sqrt(ess)) was not re-read; verify with a toy run.
- Non-centered recommendation: high (Stan guide). PyMC notebook-specific advice: low (not retrieved).

## Decisions this affects
- Reproducibility claim in the safety case: state "statistically reproducible within MCSE; bitwise only for pinned environment (lockfile, same machine/arch)". Do not claim cross-machine bitwise identity. Pin PyMC, PyTensor, NumPy, and BLAS; record seeds and hash the draws as a regression check.
- Always run `cores=1` vs `cores>1` equality test in CI to confirm the source-based inference.
- Acceptance criteria for the posterior: R-hat < 1.01, bulk and tail ESS > 400, zero divergences, plus a project-chosen MCSE bound on P(RR<1) (report p, MCSE, ESS_I).
- Model: use non-centered log-rate parameterization with exposure offset; run a tau prior-scale sensitivity analysis because 3 groups cannot identify tau.
- Do not order prior/posterior predictive calls ahead of `pm.sample` without fixing seeds (issue #5785).
