"""S1 T073: `safetycase assemble` on the shipped case, the committed inputs and the committed baseline run.

FR-011, FR-012, FR-023, FR-030, FR-031, FR-059, FR-062, SC-006. The per-spread status is re-derived here from the
results file (ADR 0009 as amended), not by calling `safetycase.case.status`.
"""
import contextlib
import copy
import io
import json
from datetime import datetime
from pathlib import Path

import pytest
import yaml
from jsonschema import Draft202012Validator

from safetycase import cli
from safetycase.case import loader
from safetycase.inputs import loader as inputs_loader

ROOT = Path(__file__).resolve().parents[2]
BASELINE = ROOT / "data/runs/4cfdc2024f11.json"
SCHEMA = Draft202012Validator(json.loads((ROOT / "schema/snapshot.schema.json").read_text()))
CAE = {"decomposition", "substitution", "concretion", "calculation", "evidence incorporation"}
STATUSES = {"supported", "unsupported", "defeated", "too close to call"}
PARAMS = {"ref", "threshold", "spreads", "mu_sd", "tau_scale", "seed"}
CASE, _ = loader.load(ROOT)
RATE_RATIO = {i for i, e in CASE.items() if "x-rate-ratio" in e}


def run(monkeypatch, *args):
    """Run `safetycase assemble` in process from the repo root; return (exit code, stderr)."""
    monkeypatch.chdir(ROOT)
    err = io.StringIO()
    with contextlib.redirect_stderr(err), pytest.raises(SystemExit) as exit_:
        cli.main(["assemble", *args])
    return exit_.value.code, err.getvalue()


@pytest.fixture(scope="module")
def baseline(tmp_path_factory):
    out = tmp_path_factory.mktemp("snap") / "snapshot.json"
    with pytest.MonkeyPatch.context() as mp:
        code, err = run(mp, "--results", str(BASELINE), "--out", str(out))  # no --inputs: the default
    assert code == 0, err
    return json.loads(out.read_text())


@pytest.fixture(scope="module")
def results():
    return json.loads(BASELINE.read_text())


def test_output_validates_against_the_schema(baseline):
    assert list(SCHEMA.iter_errors(baseline)) == []


def test_every_strategy_has_a_cae_block_type(baseline):  # FR-011
    strategies = [e for e in baseline["elements"] if e["type"] == "strategy"]
    assert strategies and all(e["x-cae-block"] in CAE for e in strategies)


def test_non_leaf_claims_carry_no_probability_score_or_confidence(baseline):  # FR-023
    for cid, c in baseline["claims"].items():
        if cid not in RATE_RATIO:
            assert set(c) <= {"status", "label", "causes", "context", "evidence"}, cid


def test_every_rate_ratio_claim_has_a_leaf_and_no_other_claim_does(baseline):  # operator, PR #56 Q4
    assert {i for i, c in baseline["claims"].items() if "leaf" in c} == RATE_RATIO


def test_meta_holds_run_release_commit_time_sources_and_params(baseline, results):  # FR-031, FR-062
    meta = baseline["meta"]
    assert meta["run_id"] == results["run_id"] == "4cfdc2024f11"
    assert meta["commit_sha"] == results["commit_sha"]
    assert isinstance(meta["release"], str) and meta["release"]
    datetime.fromisoformat(meta["built_at"].replace("Z", "+00:00"))
    assert set(meta["params"]) == PARAMS and meta["params"] == results["params"]
    assert meta["sources"] and all(
        s["cite"] and s["locator"] and s["url"].startswith("https://") and s["secondary"] is False
        for s in meta["sources"])
    cited = {(s["cite"], s["locator"], s["url"]) for s in meta["sources"]}
    assert len(cited) == len(meta["sources"])  # listed once each
    for c in baseline["claims"].values():
        for k in ("events", "miles", "benchmark"):
            if "leaf" in c:
                s = c["leaf"][k]["source"]
                assert (s["cite"], s["locator"], s["url"]) in cited


def test_vru_section_has_per_city_share_and_hub_counts_with_sources(baseline):  # FR-018, FR-062
    cities = baseline["vru"]["cities"]
    assert {"Phoenix, AZ", "San Francisco, CA", "Los Angeles, CA"} <= set(cities)
    for c in cities.values():
        assert 0 <= c["fleet_vru_share"]["value"] <= 1 and "cite" in c["fleet_vru_share"]["source"]
        assert c["vru_crashes"]["value"] <= c["all_crashes"]["value"]
    hub = inputs_loader.load(ROOT / "data/inputs.yaml")["vru_hub"]
    h = baseline["vru"]["hub"]
    assert h["human_benchmark"]["value"] == sum(v["benchmark"]["value"] for v in hub.values())
    assert h["fleet"]["value"] == sum(v["fleet"]["value"] for v in hub.values())
    assert "cite" in h["human_benchmark"]["source"] and "cite" in h["fleet"]["source"]


def expected_spread_status(cell, threshold):
    m = 2 * cell["mcse"]
    if cell["p_gt1"] - m >= threshold:
        return "defeated"
    if cell["p_lt1"] - m >= threshold:
        return "supported"
    close = abs(cell["p_lt1"] - threshold) < m or abs(cell["p_gt1"] - threshold) < m
    return "too close to call" if close else "unsupported"


def test_rate_ratio_leaf_carries_counts_miles_benchmark_and_per_spread_results(baseline, results):  # FR-030
    inputs = inputs_loader.load(ROOT / "data/inputs.yaml")
    spreads = results["params"]["spreads"]
    for cid in RATE_RATIO:
        leaf, rr = baseline["claims"][cid]["leaf"], CASE[cid]["x-rate-ratio"]
        city = inputs["cities"][rr["city"]]
        o = city["outcomes"][rr["outcome"]]
        assert leaf["events"] == {"value": o["fleet_count"]["value"], "source": o["fleet_count"]["source"]}
        assert leaf["miles"]["value"] == city["miles_m"]["value"]
        assert leaf["benchmark"] == {"value": o["benchmark_kusano"]["value"], "source": o["benchmark_kusano"]["source"]}
        assert leaf["observed"]["run_id"] == "4cfdc2024f11"
        cells = results["claims"][f"{rr['city']}.{rr['outcome']}"]
        assert list(leaf["results"]) == [f"{s:g}" for s in spreads]
        for s in spreads:
            r, cell = leaf["results"][f"{s:g}"], cells[f"{s:g}"]
            assert (r["median"], r["interval"], r["p_lt1"], r["p_gt1"], r["mcse"]) == (
                cell["median"], cell["ci95"], cell["p_lt1"], cell["p_gt1"], cell["mcse"])
            assert r["run_id"] == "4cfdc2024f11"


def test_each_spread_carries_its_status(baseline, results):  # issue #16
    threshold = results["params"]["threshold"]
    seen = set()
    for cid in RATE_RATIO:
        leaf = baseline["claims"][cid]["leaf"]
        cells = results["claims"]["{city}.{outcome}".format(**CASE[cid]["x-rate-ratio"])]
        for s, r in leaf["results"].items():
            assert r["status"] in STATUSES
            assert r["status"] == expected_spread_status(cells[s], threshold), (cid, s)
            seen.add(r["status"])
        statuses = {r["status"] for r in leaf["results"].values()}
        claim = baseline["claims"][cid]
        if "defeated" in statuses:
            assert claim["status"] == "defeated"
        if claim["status"] == "supported":
            assert statuses == {"supported"}
    assert "supported" in seen


def test_miles_needed_or_reason_only_where_a_spread_fails(baseline):  # FR-017, FR-030
    for cid in RATE_RATIO:
        c = baseline["claims"][cid]
        fails = any("spread" in x for x in c.get("causes", []))
        got = [k for k in ("miles_needed", "not_attainable") if k in c["leaf"]]
        assert len(got) == (1 if fails else 0), cid
        if "miles_needed" in c["leaf"]:
            assert c["leaf"]["miles_needed"]["run_id"] == "4cfdc2024f11"


def test_snapshot_never_says_conforms(baseline):  # FR-049
    assert "conforms" not in json.dumps(baseline).lower()


def test_failed_diagnostics_run_exits_non_zero_and_writes_nothing(monkeypatch, tmp_path):  # FR-059
    params = json.loads(BASELINE.read_text())["params"]
    failed = {"run_id": "bad000000001", "status": "failed: diagnostics", "params": params}
    (tmp_path / "r.json").write_text(json.dumps(failed))
    out = tmp_path / "out" / "snapshot.json"
    code, err = run(monkeypatch, "--results", str(tmp_path / "r.json"), "--out", str(out))
    assert code != 0 and "failed: diagnostics" in err
    assert not out.parent.exists()


def test_output_without_run_id_exits_non_zero_naming_its_path(monkeypatch, tmp_path):  # FR-012
    bad = json.loads(BASELINE.read_text())
    del bad["run_id"]
    (tmp_path / "r.json").write_text(json.dumps(bad))
    out = tmp_path / "snapshot.json"
    code, err = run(monkeypatch, "--results", str(tmp_path / "r.json"), "--out", str(out))
    assert code != 0 and "run_id" in err and str(tmp_path / "r.json") in err
    assert not out.exists()


def test_input_without_source_exits_non_zero_naming_its_path(monkeypatch, tmp_path):  # FR-012
    inputs = yaml.safe_load((ROOT / "data/inputs.yaml").read_text())
    del inputs["cities"]["phoenix"]["miles_m"]["source"]
    (tmp_path / "inputs.yaml").write_text(yaml.safe_dump(inputs))
    out = tmp_path / "snapshot.json"
    code, err = run(monkeypatch, "--results", str(BASELINE), "--inputs", str(tmp_path / "inputs.yaml"),
                    "--out", str(out))
    assert code != 0 and "cities.phoenix.miles_m" in err
    assert not out.exists()


def test_hub_input_without_source_exits_non_zero_naming_its_path(monkeypatch, tmp_path):  # FR-012, FR-018
    inputs = yaml.safe_load((ROOT / "data/inputs.yaml").read_text())
    del inputs["vru_hub"]["cyclist"]["fleet"]["source"]
    (tmp_path / "inputs.yaml").write_text(yaml.safe_dump(inputs))
    code, err = run(monkeypatch, "--results", str(BASELINE), "--inputs", str(tmp_path / "inputs.yaml"),
                    "--out", str(tmp_path / "snapshot.json"))
    assert code != 0 and "vru_hub.cyclist.fleet" in err


def test_a_result_cell_missing_for_a_spread_exits_non_zero(monkeypatch, tmp_path):
    bad = copy.deepcopy(json.loads(BASELINE.read_text()))
    del bad["claims"]["phoenix.any_injury"]["0.4"]
    (tmp_path / "r.json").write_text(json.dumps(bad))
    code, err = run(monkeypatch, "--results", str(tmp_path / "r.json"), "--out", str(tmp_path / "s.json"))
    assert code != 0 and "phoenix.any_injury" in err
