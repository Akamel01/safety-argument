"""S1: run identity, parameter ranges, summaries and a tiny-sampler CLI run (T059, T060, T061; FR-014, FR-020).

The sampling test runs in CI only (the Mac runs no models); the rest is pure.
"""
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np
import pytest
import yaml

from safetycase.model import params as P
from safetycase.model import summaries

ROOT = Path(__file__).resolve().parents[2]
SHA = "0123456789abcdef0123456789abcdef01234567"


def cli(*args, **env):
    return subprocess.run(["uv", "run", "--quiet", "safetycase", *args], cwd=ROOT, capture_output=True, text=True,
                          env={**os.environ, **env})


def test_defaults_and_sorted_spreads():
    p = P.load({"spreads": [0.4, 0, 0.2]})
    assert p == {"ref": "release", "threshold": 0.95, "spreads": [0.0, 0.2, 0.4], "mu_sd": 1.0,
                 "tau_scale": 0.5, "seed": 20261208}
    assert P.load({})["spreads"] == [0.0, 0.2, 0.4]


def test_defaults_match_inputs_yaml():
    d = yaml.safe_load((ROOT / "data/inputs.yaml").read_text())["parameters"]
    p = P.load({})
    assert {k: p[k] for k in ("threshold", "mu_sd", "tau_scale", "seed")} == {k: d[k]["value"] for k in d}


@pytest.mark.parametrize("bad", [
    {"threshold": 0.79}, {"threshold": 0.9991}, {"spreads": []}, {"spreads": [0, 0.1, 0.2, 0.3, 0.4, 0.5]},
    {"spreads": [0, 0]}, {"spreads": [-0.1]}, {"spreads": [1.01]}, {"spreads": [float("nan")]},
    {"mu_sd": 0.09}, {"mu_sd": 5.1}, {"tau_scale": 0.04}, {"tau_scale": 2.1}, {"seed": -1}, {"seed": 2**31},
    {"seed": 1.5}, {"seed": True}, {"ref": "v1"}, {"extra": 1}, {"threshold": "0.9"},
])
def test_out_of_range_rejected(bad):
    with pytest.raises(P.ParamsError):
        P.load(bad)


@pytest.mark.parametrize("ok", [
    {"threshold": 0.8}, {"threshold": 0.999}, {"spreads": [1.0]}, {"spreads": [0, 0.25, 0.5, 0.75, 1]},
    {"mu_sd": 0.1}, {"mu_sd": 5}, {"tau_scale": 0.05}, {"tau_scale": 2}, {"seed": 0}, {"seed": 2**31 - 1},
    {"ref": "main"},
])
def test_range_edges_accepted(ok):
    P.load(ok)


def test_run_id_is_sha256_of_canonical_json():
    p = P.load({"spreads": [0.2, 0, 0.4]})
    canon = json.dumps({"commit_sha": SHA, "params": p}, sort_keys=True, separators=(",", ":"))
    assert P.run_id(p, SHA) == hashlib.sha256(canon.encode()).hexdigest()[:12]
    assert re.fullmatch(r"[0-9a-f]{12}", P.run_id(p, SHA))


def test_run_id_same_input_same_id_other_seed_or_sha_other_id():
    a, b = P.load({"spreads": [0, 0.2]}), P.load({"spreads": [0.2, 0]})  # order of spreads does not matter
    assert P.run_id(a, SHA) == P.run_id(b, SHA)
    assert P.run_id(a, SHA) != P.run_id(P.load({"spreads": [0, 0.2], "seed": 1}), SHA)
    assert P.run_id(a, SHA) != P.run_id(a, SHA[:-1] + "0")
    assert P.run_id(P.load({"threshold": 1 - 0.05}), SHA) == P.run_id(P.load({"threshold": 0.95}), SHA)


def fake_draws(p_lt1, chains=4, draws=2500, seed=0):
    """RR draws (chain, draw) with a known share below 1, iid."""
    rng = np.random.default_rng(seed)
    return np.where(rng.random((chains, draws)) < p_lt1, 0.5, 2.0) * np.exp(rng.normal(0, 0.01, (chains, draws)))


def test_summary_fields_and_mcse_formula():
    s = summaries.cell(fake_draws(0.9))
    assert set(s) == {"median", "ci95", "p_lt1", "p_gt1", "mcse", "ess_i", "n_lt1"}
    assert s["p_lt1"] + s["p_gt1"] == pytest.approx(1)
    assert s["n_lt1"] == round(s["p_lt1"] * 10000)
    assert s["mcse"] == pytest.approx(np.sqrt(s["p_lt1"] * (1 - s["p_lt1"]) / s["ess_i"]))
    assert 0.88 < s["p_lt1"] < 0.92 and 0 < s["ess_i"] <= 10100
    assert s["ci95"][0] < s["median"] < s["ci95"][1]


def test_summary_when_every_draw_is_below_one():
    s = summaries.cell(fake_draws(1.0))
    assert (s["p_lt1"], s["p_gt1"], s["n_lt1"], s["mcse"]) == (1.0, 0.0, 10000, 0.0) and s["ess_i"] > 0


@pytest.mark.skipif(not os.environ.get("CI"), reason="samples: the Mac runs no models, CI only")
def test_tiny_sampler_run_writes_results_and_prints_run_id(tmp_path):
    pf = tmp_path / "p.json"
    pf.write_text(json.dumps({"spreads": [0, 0.2], "seed": 7}))
    out = tmp_path / "results"
    args = ("run", "--params", str(pf), "--results-dir", str(out))
    r = cli(*args, SAFETYCASE_TINY="1")
    assert r.returncode == 0, r.stderr
    sha = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    rid = re.search(r"run_id[ =:]+([0-9a-f]{12})\b", r.stdout).group(1)
    assert rid == P.run_id(P.load({"spreads": [0, 0.2], "seed": 7}), sha)
    res = json.loads((out / f"{rid}.json").read_text())
    assert {"run_id", "ref", "commit_sha", "status", "params", "claims", "diagnostics"} <= set(res)
    assert res["run_id"] == rid and res["commit_sha"] == sha and res["params"]["seed"] == 7
    claims = res["claims"]
    assert sorted(claims) == ["los_angeles.any_injury", "phoenix.any_injury", "san_francisco.any_injury"]
    for by_spread in claims.values():
        assert sorted(by_spread) == ["0", "0.2"]
        for s in by_spread.values():
            assert set(s) == {"median", "ci95", "p_lt1", "p_gt1", "mcse", "ess_i", "n_lt1"}
            assert 0 <= s["p_lt1"] <= 1 and s["ess_i"] > 0 and s["ci95"][0] <= s["median"] <= s["ci95"][1]
    assert sorted(res["diagnostics"]["fits"]) == ["any_injury@0", "any_injury@0.2"]
    r2 = cli(*args, SAFETYCASE_TINY="1")
    assert r2.returncode == 0 and rid in r2.stdout  # identical input, identical id
    pf.write_text(json.dumps({"spreads": [0, 0.2], "seed": 8}))
    assert rid not in cli(*args, SAFETYCASE_TINY="1").stdout  # a different seed, a different id
