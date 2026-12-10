"""Run parameters, their ranges (data-model.md Run parameters, ADR 0024) and the run identity (ADR 0015, FR-020)."""
import hashlib
import json
import math

DEFAULTS = {"ref": "release", "threshold": 0.95, "spreads": [0.0, 0.2, 0.4], "mu_sd": 1.0, "tau_scale": 0.5,
            "seed": 20261208}  # seed: docs/model-spec.md Sampler
REFS = ("release", "main")
RANGES = {"threshold": (0.80, 0.999), "mu_sd": (0.1, 5), "tau_scale": (0.05, 2)}
SPREAD_RANGE, SPREAD_COUNT, SEED_MAX = (0, 1.0), (1, 5), 2**31 - 1


class ParamsError(ValueError):
    pass


def _num(k, v, lo, hi):
    if isinstance(v, bool) or not isinstance(v, int | float) or not math.isfinite(v) or not lo <= v <= hi:
        raise ParamsError(f"{k}: {v!r} is not a finite number in [{lo}, {hi}]")
    return float(v)


def load(d):
    """Defaults filled in, ranges enforced, no other fields; the result is the canonical params dict."""
    if not isinstance(d, dict):
        raise ParamsError("params: not a JSON object")
    if extra := sorted(set(d) - set(DEFAULTS)):
        raise ParamsError(f"{extra[0]}: unknown parameter")
    d = {**DEFAULTS, **d}
    if d["ref"] not in REFS:
        raise ParamsError(f"ref: {d['ref']!r} is not one of {REFS}")
    seed = d["seed"]
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= SEED_MAX:
        raise ParamsError(f"seed: {seed!r} is not an integer in [0, {SEED_MAX}]")
    sp = d["spreads"]
    if not isinstance(sp, list) or not SPREAD_COUNT[0] <= len(sp) <= SPREAD_COUNT[1]:
        raise ParamsError(f"spreads: need {SPREAD_COUNT[0]} to {SPREAD_COUNT[1]} values")
    sp = sorted(_num("spreads", s, *SPREAD_RANGE) for s in sp)
    if len(set(sp)) != len(sp):
        raise ParamsError("spreads: values must be unique")
    return {"ref": d["ref"], "spreads": sp, "seed": seed,
            **{k: _num(k, d[k], *r) for k, r in RANGES.items()}}


def run_id(params, commit_sha):
    """First 12 hex digits of sha256 over canonical JSON (sorted keys, no whitespace) of params and commit SHA."""
    canon = json.dumps({"commit_sha": commit_sha, "params": params}, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canon.encode()).hexdigest()[:12]
