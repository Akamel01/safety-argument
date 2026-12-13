"""The hierarchical model of docs/model-spec.md, one fit per outcome and spread (ADR 0005)."""
import numpy as np
import pymc as pm

from safetycase.model.constants import CHAINS, DRAWS, RETRY_TARGET_ACCEPT, TARGET_ACCEPT, TUNE  # noqa: F401


def sample(miles, counts, bench, spread, mu_sd, tau_scale, seed, target_accept=TARGET_ACCEPT,
           chains=CHAINS, tune=TUNE, draws=DRAWS):
    """miles, counts, bench: arrays over the cities. spread s gives sigma_s = ln(1 + s); s = 0 fixes B_c = b_co.

    No prior or posterior predictive call before pm.sample (PyMC #5785); cores=1 and random_seed=seed.
    """
    sigma = np.log1p(spread)
    with pm.Model(coords={"city": range(len(counts))}):
        mu = pm.Normal("mu", 0, mu_sd)
        tau = pm.HalfNormal("tau", tau_scale)
        z = pm.Normal("z", 0, 1, dims="city")
        log_rr = pm.Deterministic("logRR", mu + tau * z, dims="city")
        log_b = pm.Normal("logB", np.log(bench), sigma, dims="city") if sigma > 0 else np.log(bench)
        pm.Poisson("k", mu=miles * pm.math.exp(log_b + log_rr), observed=counts, dims="city")
        return pm.sample(draws=draws, tune=tune, chains=chains, cores=1, target_accept=target_accept,
                         random_seed=seed, progressbar=False)
