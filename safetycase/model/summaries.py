"""Posterior summaries and diagnostics per claim and spread (docs/model-spec.md; FR-014, FR-015, research/11)."""
import math

import arviz as az
import numpy as np

from safetycase.model.constants import DIVERGENCES_MAX, ESS_MIN, RHAT_MAX

NAMES = ["mu", "tau", "logRR"]


def cell(rr):
    """rr: RR draws shaped (chain, draw). p = share below 1, MCSE = sqrt(p(1-p)/ESS_I) of the 0/1 indicator.

    P(RR > 1) = 1 - p (ties have probability zero), and its indicator has the same ESS, so one mcse serves both.
    """
    ind = (rr < 1).astype(float)
    p = float(ind.mean())
    ess_i = float(az.ess(ind, method="mean"))
    lo, med, hi = (float(x) for x in np.quantile(rr, [0.025, 0.5, 0.975]))
    return {"median": med, "ci95": [lo, hi], "p_lt1": p, "p_gt1": 1 - p, "mcse": math.sqrt(p * (1 - p) / ess_i),
            "ess_i": ess_i, "n_lt1": int(ind.sum())}


def passes(d):
    """Written so that NaN fails."""
    return bool(d["rhat_max"] < RHAT_MAX and d["ess_bulk_min"] > ESS_MIN and d["ess_tail_min"] > ESS_MIN
                and d["divergences"] <= DIVERGENCES_MAX)


def _worst(ds, f):  # np.max / np.min over the list propagate NaN, so a NaN diagnostic fails
    return float(f([f(ds[v].values) for v in ds.data_vars]))


def diagnostics(idata):
    d = {"rhat_max": _worst(az.rhat(idata, var_names=NAMES), np.max),  # rank-normalized split R-hat
         "ess_bulk_min": _worst(az.ess(idata, var_names=NAMES, method="bulk"), np.min),
         "ess_tail_min": _worst(az.ess(idata, var_names=NAMES, method="tail"), np.min),
         "divergences": int(idata.sample_stats["diverging"].values.sum())}
    return {**d, "passed": passes(d)}


def summarize(idata, cities):
    """({city: summary}, diagnostics) for one fit."""
    rr = np.exp(idata.posterior["logRR"].values)  # (chain, draw, city)
    return {c: cell(rr[:, :, i]) for i, c in enumerate(cities)}, diagnostics(idata)
