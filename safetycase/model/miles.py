"""Miles needed: a closed-form planning approximation per rate-ratio claim (ADR 0013, FR-017, docs/model-spec.md).

Pure and deterministic: no sampling, no hierarchical model. It ignores partial pooling, so it is a planning estimate.
Units: `m` and the result are in millions of rider-only miles, `b` and `k / m` in crashes per million miles.
"""
import math

import numpy as np
from scipy.special import gammainc, ndtr

NODES, WEIGHTS = np.polynomial.hermite_e.hermegauss(200)  # fixed quadrature for E over z ~ Normal(0, 1)
WEIGHTS = WEIGHTS / math.sqrt(2 * math.pi)
TOLERANCE = 0.01  # ADR 0013: 1% relative tolerance on the extra miles
MAX_DOUBLINGS, MAX_EXTRA = 60, 1e12  # search cap: 1e12 million miles
MET_AT_ZERO = "met under the single-city estimate; pooling across cities keeps it unsupported"
NOT_AT_RATE = "not attainable at the current rate"
NOT_UNCERTAINTY = "not attainable: benchmark uncertainty dominates"


def p_below(k, m, b, sigma, extra):
    """P(RR < 1) after `extra` more miles at the observed rate r = k/m (ADR 0013, line 1)."""
    shape = 0.5 + k + (k / m) * extra  # Gamma(0.5 + k + r*dm, m + dm): Jeffreys prior
    rate = m + extra
    return float(WEIGHTS @ gammainc(shape, rate * b * np.exp(sigma * NODES)))  # B = b * exp(sigma * z)


def miles_needed(k, m, b, largest_spread, threshold):
    """(reason, None) when not attainable, else (None, extra miles in millions); the order is (a), (b), (c)."""
    r = k / m
    if r >= b:  # (a)
        return NOT_AT_RATE, None
    sigma = math.log(1 + largest_spread)
    if r > 0 and sigma > 0 and ndtr(-math.log(r / b) / sigma) < threshold:  # (b); r = 0 cannot fail it
        return NOT_UNCERTAINTY, None
    if p_below(k, m, b, sigma, 0.0) >= threshold:  # the approximation already meets the criterion
        return None, 0.0

    def meets(x):
        return p_below(k, m, b, sigma, x) >= threshold

    lo = hi = m  # bracket on a log scale: P rises with extra miles, so double until it meets
    for _ in range(MAX_DOUBLINGS):
        if meets(hi) or hi > MAX_EXTRA:
            break
        lo, hi = hi, hi * 2
    if not meets(hi):  # the threshold sits at the sigma limit: no finite number of miles gets there
        return NOT_UNCERTAINTY, None
    while lo == hi or meets(lo):  # only when the first guess already met: halve until it does not
        lo /= 2
    while hi / lo - 1 > TOLERANCE:  # bisection on log(extra miles)
        mid = math.sqrt(lo * hi)
        lo, hi = (lo, mid) if meets(mid) else (mid, hi)
    return None, hi
