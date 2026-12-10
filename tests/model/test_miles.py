"""S1 T071: miles needed through `safetycase assemble` on fixture results (FR-017, ADR 0013).

The pure function is not called here. The reference P(RR < 1) below is an independent implementation (adaptive
quadrature), so the tests do not share code with `safetycase/model/miles.py`.
"""
import contextlib
import io
import json
import math
from pathlib import Path

import pytest
import yaml
from jsonschema import Draft202012Validator
from scipy import integrate, stats

from safetycase import cli

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = Draft202012Validator(json.loads((ROOT / "schema/snapshot.schema.json").read_text()))
THRESHOLD = 0.875
A = "not attainable at the current rate"
B = "not attainable: benchmark uncertainty dominates"
FAIL_CELL = {"median": 1.0, "ci95": [0.5, 1.5], "p_lt1": 0.5, "p_gt1": 0.5, "mcse": 0.0078125, "ess_i": 1000.0,
             "n_lt1": 1000}
OK_CELL = {**FAIL_CELL, "p_lt1": 0.96875, "p_gt1": 0.03125}
WORSE_CELL = {**FAIL_CELL, "p_lt1": 0.03125, "p_gt1": 0.96875}
CASE = {"G-top": {"text": "Rate-ratio claim.", "supportedBy": "Sn-ev",
                  "x-rate-ratio": {"city": "phoenix", "outcome": "any_injury"}},
        "Sn-ev": {"text": "Evidence."}}
OPEN = {"id": "D-1", "type": "rebutting", "target": "G-top", "status": "open", "reason": "Toy reason."}


def assemble(tmp_path, k, m, b, spreads=(0, 0.2, 0.4), cell=FAIL_CELL, case=CASE, defeaters=(), drop_city=False,
             threshold=THRESHOLD):
    inputs = yaml.safe_load((ROOT / "data/inputs.yaml").read_text())
    phoenix = inputs["cities"]["phoenix"]
    phoenix["miles_m"]["value"] = m
    phoenix["outcomes"]["any_injury"]["fleet_count"]["value"] = k
    phoenix["outcomes"]["any_injury"]["benchmark_kusano"]["value"] = b
    if drop_city:
        del inputs["cities"]["phoenix"]
    res = {"run_id": "miles-0001", "status": "ok",
           "params": {"ref": "release", "threshold": threshold, "spreads": list(spreads), "mu_sd": 1,
                      "tau_scale": 0.5, "seed": 1},
           "claims": {"phoenix.any_injury": {f"{s:g}": cell for s in spreads}}}
    std = [{"standard": "gsn3", "clause": "all", "title": "GSN Community Standard", "relation": "addresses",
            "level": "P"}]  # FR-045: the build wants a reference on every claim and defeater
    case = {i: {**e, "x-std": std} if i.startswith("G-") else e for i, e in case.items()}
    defeaters = [{**d, "x-std": std} for d in defeaters]
    for name, doc in (("case", case), ("defeaters", list(defeaters)), ("results", res), ("inputs", inputs)):
        (tmp_path / f"{name}.yaml").write_text(yaml.safe_dump(doc))
    (tmp_path / "results.json").write_text(json.dumps(res))
    out = tmp_path / "snapshot.json"
    err = io.StringIO()
    with contextlib.redirect_stderr(err), pytest.raises(SystemExit) as exit_:
        cli.main(["assemble", "--case", str(tmp_path / "case.yaml"), "--results", str(tmp_path / "results.json"),
                  "--inputs", str(tmp_path / "inputs.yaml"), "--out", str(out)])
    return exit_.value.code, err.getvalue(), out


def claim(tmp_path, *args, **kw):
    code, err, out = assemble(tmp_path, *args, **kw)
    assert code == 0, err
    snap = json.loads(out.read_text())
    assert list(SCHEMA.iter_errors(snap)) == []
    return snap["claims"]["G-top"]


def leaf(tmp_path, *args, **kw):
    return claim(tmp_path, *args, **kw)["leaf"]


def p_lt1(k, m, b, sigma, extra):
    """P(fleet rate < benchmark) after `extra` more million miles at the observed rate k/m."""
    shape, scale = 0.5 + k + (k / m) * extra, 1 / (m + extra)
    if not sigma:
        return stats.gamma.cdf(b, shape, scale=scale)

    def f(z):
        return stats.gamma.cdf(b * math.exp(sigma * z), shape, scale=scale) * stats.norm.pdf(z)

    return integrate.quad(f, -12, 12, epsabs=1e-12, epsrel=1e-12, limit=400)[0]


def no_miles(c):  # every rate-ratio claim has a leaf (operator, PR #56 Q4); only a failing spread adds miles needed
    return not {"miles_needed", "not_attainable", "miles_note"} & set(c["leaf"])


def only_one(leaf_):
    assert sum(key in leaf_ for key in ("miles_needed", "not_attainable")) == 1


def test_a_observed_rate_above_benchmark(tmp_path):
    leaf_ = leaf(tmp_path, k=24, m=10, b=2.0)
    only_one(leaf_)
    assert leaf_["not_attainable"] == A


def test_a_observed_rate_equal_to_benchmark(tmp_path):
    assert leaf(tmp_path, k=20, m=10, b=2.0)["not_attainable"] == A


def test_a_wins_over_b_when_both_hold(tmp_path):
    # r > b also gives Phi(-ln(r/b)/sigma) < 0.5 < threshold; the order is (a) first
    assert leaf(tmp_path, k=40, m=10, b=2.0)["not_attainable"] == A


def test_b_benchmark_uncertainty_dominates(tmp_path):
    # r = 1.8, b = 2, sigma = ln 1.4: Phi(0.313) = 0.62 < 0.875
    leaf_ = leaf(tmp_path, k=18, m=10, b=2.0)
    only_one(leaf_)
    assert leaf_["not_attainable"] == B


def test_b_uses_the_largest_spread(tmp_path):
    # r = 1.4, b = 2: at spread 0.2 Phi(1.99) = 0.977 passes; at spread 0.4 Phi(1.06) = 0.855 < 0.875 is (b)
    (tmp_path / "small").mkdir()
    (tmp_path / "large").mkdir()
    assert "miles_needed" in leaf(tmp_path / "small", k=14, m=10, b=2.0, spreads=(0, 0.2))
    assert leaf(tmp_path / "large", k=14, m=10, b=2.0, spreads=(0, 0.4))["not_attainable"] == B


def test_c_miles_needed_meets_the_criterion_within_one_percent(tmp_path):
    k, m, b = 2, 1, 3.5
    leaf_ = leaf(tmp_path, k=k, m=m, b=b)
    only_one(leaf_)
    extra = leaf_["miles_needed"]["value"]
    sigma = math.log(1.4)
    assert extra > 0
    assert p_lt1(k, m, b, sigma, extra) >= THRESHOLD
    assert p_lt1(k, m, b, sigma, extra / 1.011) < THRESHOLD  # the answer is at most 1.1% too large
    assert leaf_["miles_needed"]["run_id"] == "miles-0001"


def test_c_is_deterministic(tmp_path):
    for d in ("x", "y"):
        (tmp_path / d).mkdir()
    assert leaf(tmp_path / "x", k=2, m=1, b=3.5) == leaf(tmp_path / "y", k=2, m=1, b=3.5)


def test_more_spread_needs_more_miles(tmp_path):
    (tmp_path / "wide").mkdir()
    (tmp_path / "flat").mkdir()
    wide = leaf(tmp_path / "wide", k=2, m=1, b=3.5, spreads=(0, 0.4))["miles_needed"]["value"]
    flat = leaf(tmp_path / "flat", k=2, m=1, b=3.5, spreads=(0,))["miles_needed"]["value"]
    assert wide > flat


def test_spread_zero_set_never_gives_b(tmp_path):
    # sigma = 0: the data that is (b) at spread 0.4 gets miles; only (a) or (c) can occur
    k, m, b = 2, 1, 2.5
    leaf_ = leaf(tmp_path, k=k, m=m, b=b, spreads=(0,))
    only_one(leaf_)
    extra = leaf_["miles_needed"]["value"]
    assert p_lt1(k, m, b, 0, extra) >= THRESHOLD
    assert p_lt1(k, m, b, 0, extra / 1.011) < THRESHOLD


def test_spread_zero_set_still_gives_a(tmp_path):
    assert leaf(tmp_path, k=24, m=10, b=2.0, spreads=(0,))["not_attainable"] == A


def test_leaf_carries_sourced_inputs(tmp_path):
    leaf_ = leaf(tmp_path, k=24, m=10, b=2.0)
    assert (leaf_["events"]["value"], leaf_["miles"]["value"], leaf_["benchmark"]["value"]) == (24, 10, 2.0)
    assert leaf_["observed"]["value"] == pytest.approx(2.4)
    assert all("cite" in leaf_[f]["source"] for f in ("events", "miles", "benchmark"))


def test_open_defeater_only_gets_no_value(tmp_path):
    c = claim(tmp_path, k=10, m=10, b=2.0, cell=OK_CELL, defeaters=[OPEN])
    assert c["status"] == "unsupported" and c["causes"] == [{"defeater": "D-1"}]
    assert no_miles(c)


def test_failing_criterion_and_open_defeater_still_gets_a_value(tmp_path):
    c = claim(tmp_path, k=2, m=1, b=3.5, defeaters=[OPEN])
    assert c["causes"][-1] == {"defeater": "D-1"} and "miles_needed" in c["leaf"]


def test_supported_claim_gets_no_value(tmp_path):
    c = claim(tmp_path, k=10, m=10, b=2.0, cell=OK_CELL)
    assert c["status"] == "supported" and no_miles(c)


def test_defeated_claim_gets_no_value(tmp_path):
    c = claim(tmp_path, k=24, m=10, b=2.0, cell=WORSE_CELL)
    assert c["status"] == "defeated" and no_miles(c)


def test_undeveloped_claim_gets_no_value(tmp_path):
    case = {"G-top": {**CASE["G-top"], "undeveloped": True, "supportedBy": None}}
    c = claim(tmp_path, k=2, m=1, b=3.5, case=case)
    assert c["status"] == "unsupported" and no_miles(c)


def test_missing_city_in_inputs_exits_non_zero_naming_the_city(tmp_path):
    code, err, _ = assemble(tmp_path, k=2, m=1, b=3.5, drop_city=True)
    assert code == 1 and "phoenix" in err


def test_c_is_zero_when_the_approximation_already_meets_the_criterion(tmp_path):
    # the hierarchical run says the criterion fails; the closed form (no pooling) says it holds already
    assert leaf(tmp_path, k=10, m=10, b=2.0)["miles_needed"]["value"] == 0


def test_threshold_just_below_the_sigma_limit_is_b_not_a_hang(tmp_path):
    # Phi(-ln(r/b)/sigma) is 0.913000; the threshold 0.9129 is just under it; (b) misses it, the search never meets
    assert leaf(tmp_path, k=7, m=10, b=1.0, spreads=(0.3,), threshold=0.9129)["not_attainable"] == B


def test_threshold_near_one_terminates_with_one_answer(tmp_path):
    leaf_ = leaf(tmp_path, k=2, m=1, b=3.5, spreads=(0,), threshold=0.999)
    only_one(leaf_)


def test_huge_miles_terminates_with_one_answer(tmp_path):
    leaf_ = leaf(tmp_path, k=400000, m=1000000, b=1.0, spreads=(0.3,), threshold=0.999)
    only_one(leaf_)


def test_zero_miles_carries_the_note(tmp_path):
    leaf_ = leaf(tmp_path, k=10, m=10, b=2.0)
    assert leaf_["miles_needed"]["value"] == 0
    assert leaf_["miles_note"] == "met under the single-city estimate; pooling across cities keeps it unsupported"


def test_positive_miles_carry_no_note(tmp_path):
    assert "miles_note" not in leaf(tmp_path, k=2, m=1, b=3.5)
