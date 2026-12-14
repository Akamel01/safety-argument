# Model specification (owner: the operator, as statistics owner)

Status: accepted by the operator 2026-12-08 (challenge T7). The operator owns this file, and changes to it go through the escalation trigger in FACTORY.md. Sources: ADR 0005, ADR 0013, research/06 and research/11.

## Data (`data/inputs.yaml`, every value cited)
For each city c (Phoenix, San Francisco, Los Angeles):
- `M_c`: rider-only miles, in millions (Kusano et al. 2025, Table 3).

For each city and outcome o (any-injury, airbag, serious+):
- `k_co`: the fleet crash count (Kusano 2025, Table 3).
- `b_co`: the human benchmark in crashes per million miles. The default is Kusano 2025 Table 4, dynamic-adjusted (operator, 2026-12-08). Scanlon et al. 2024 static is the sensitivity input for the like-for-like defeater.

## Model (fit separately for each outcome o and each spread s)
```
mu      ~ Normal(0, mu_sd)                 # mu_sd default 1
tau     ~ HalfNormal(tau_scale)            # tau_scale default 0.5
z_c     ~ Normal(0, 1)                     # non-centered
logRR_c = mu + tau * z_c
logB_c  ~ Normal(log b_co, sigma_s)        # sigma_s = ln(1 + s); s = 0 fixes B_c = b_co
k_co    ~ Poisson(M_c * exp(logB_c + logRR_c))
```
There are 3 cities per fit, and τ is weakly identified by design (research/11). τ-scale sensitivity is an owner parameter, not hidden.

## Sampler
The sampler settings and thresholds below live in `safetycase/model/constants.py` (the default seed in `safetycase/model/params.py`); `assemble` carries them into the snapshot (`meta.diagnostics`).

NUTS with 4 chains, 2,000 tuning steps and 2,500 draws per chain (10,000 draws in total), `target_accept` 0.95, `cores=1` and `random_seed=seed`. No prior or posterior predictive call comes before `pm.sample` (PyMC #5785). PyMC, PyTensor and NumPy are pinned in `uv.lock`.
Default seed: 20261208 (orchestrator default, 2026-12-09; owner-editable).

## Diagnostics (all must hold, or the run fails with reason `diagnostics`)
- Rank-normalized split R-hat below 1.01 for mu, tau and every logRR.
- Bulk ESS and tail ESS above 400.
- Zero divergences.

One automatic retry with `target_accept` 0.99 is allowed. The retry is recorded in the results. If the diagnostics still fail, the run ends `failed: diagnostics`: no claim status is derived from it and it cannot be published (FR-059).

## Run time (SC-011, ADR 0024)
On the box with the default parameters (3 spreads) a run takes 180 s or less (raised from 120 s by the operator, 2026-12-10, after measuring 97 to 153 s on the shared box); with 5 spreads 300 s or less; the worker kills any run at 600 s.

## Decision rule for a rate-ratio claim
- p = the share of draws with RR_c < 1.
- ESS_I = the ESS of that 0/1 indicator.
- MCSE = sqrt(p(1−p)/ESS_I).
- For each spread s, the criterion is met if p − 2·MCSE ≥ threshold.
- A claim is supported when the criterion is met at every spread and the claim has no open defeater (ADR 0009).
- If |p − threshold| < 2·MCSE at any spread, the claim shows "too close to call at this run size" and counts as unsupported.

The results store p, MCSE, ESS_I and the number of draws with RR below 1 for each claim and spread (research/11).

## Miles needed when the spread is 0 (FR-017)
When the largest spread in the set is 0, sigma = ln(1 + 0) = 0, so the "benchmark uncertainty dominates" case (b) does not apply; only "not attainable at the current rate" (a) or the additional miles (c) can occur.

## Reproducibility (AC-16)
Reruns are byte-identical only on the same host with the same lockfile. Across machines, reruns are statistically equal within MCSE, and the site says so. A CI test checks that `cores=1` and `cores=4` give the same draws.

## Parameter recovery (AC-15)
- Truth: RR = 0.2 (Phoenix), 0.5 (San Francisco) and 0.9 (Los Angeles), for every outcome.
- Spread 0, default priors and the default seed.
- Counts are simulated as Poisson(exposure × b_co × RR) with a fixed simulation seed.
- Exposure is 100× the real miles (operator, 2026-12-08). At 10×, the serious+ cells would have about 8 expected crashes each, and Poisson noise alone would fail the ±15% check about two-thirds of the time.

## Miles needed
See ADR 0013. It is closed-form and per claim, and it ignores pooling, so it is labelled as a planning approximation.

When the closed form needs 0 extra miles but the hierarchical run leaves the claim unsupported, the leaf carries `miles_note` ("met under the single-city estimate; pooling across cities keeps it unsupported") next to `miles_needed = 0` (decided by operator 2026-12-10 on PR #56).
