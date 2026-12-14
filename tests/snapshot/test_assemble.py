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
BASELINE_ID = (ROOT / "data/runs/BASELINE").read_text().strip()  # the one pin: build-site.sh reads it too
BASELINE = ROOT / f"data/runs/{BASELINE_ID}.json"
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
            assert set(c) <= {"status", "label", "causes", "context", "evidence", "undeveloped"}, cid


def test_every_rate_ratio_claim_has_a_leaf_and_no_other_claim_does(baseline):  # operator, PR #56 Q4
    assert {i for i, c in baseline["claims"].items() if "leaf" in c} == RATE_RATIO


def test_meta_holds_run_release_commit_time_sources_and_params(baseline, results):  # FR-031, FR-062
    meta = baseline["meta"]
    assert meta["run_id"] == results["run_id"] == BASELINE_ID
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


def test_vru_per_city_share_is_pinned_to_the_fixture_rows(baseline):  # FR-018: counts known from the hand-made CSV
    phoenix = baseline["vru"]["cities"]["Phoenix, AZ"]
    assert (phoenix["fleet_vru_share"]["value"], phoenix["vru_crashes"]["value"], phoenix["all_crashes"]["value"]) == (
        0.5, 1, 2)
    assert phoenix["fleet_vru_share"]["source"]["cite"].startswith("TEST FIXTURE")
    for c in baseline["vru"]["cities"].values():
        assert 0 <= c["fleet_vru_share"]["value"] <= 1 and c["vru_crashes"]["value"] <= c["all_crashes"]["value"]


def test_vru_hub_has_each_group_straight_from_inputs(baseline):  # FR-018, FR-062: no arithmetic on a cited number
    hub = inputs_loader.load(ROOT / "data/inputs.yaml")["vru_hub"]
    groups = baseline["vru"]["hub"]["groups"]
    assert {g: (v["human_benchmark"]["value"], v["fleet"]["value"]) for g, v in groups.items()} == {
        "pedestrian": (93, 7), "cyclist": (65, 9), "motorcycle": (43, 8)}
    for g, v in groups.items():
        for out, field in (("human_benchmark", "benchmark"), ("fleet", "fleet")):
            assert v[out]["source"] == {f: hub[g][field]["source"][f] for f in ("cite", "locator", "url")}


def test_vru_hub_total_says_how_it_is_derived(baseline):  # the hub page shows no total
    h = baseline["vru"]["hub"]
    assert (h["human_benchmark"]["value"], h["fleet"]["value"]) == (201, 24)
    for k in ("human_benchmark", "fleet"):
        loc = h[k]["source"]["locator"]
        assert loc.startswith("sum of the Pedestrian, Cyclist and Motorcycle rows, ")
        assert "Vulnerable road user comparison, all locations" in loc
        assert h[k]["source"]["url"] == "https://waymo.com/safety/impact/"


def test_meta_sources_list_every_source_in_the_inputs(baseline):  # FR-031: priors, parameters and ODD too
    inputs = inputs_loader.load(ROOT / "data/inputs.yaml")
    want = set()

    def walk(n):
        if isinstance(n, dict):
            if {"cite", "locator", "url"} <= set(n):
                want.add((n["cite"], n["locator"], n["url"]))
            for v in n.values():
                walk(v)

    walk(inputs)
    have = {(s["cite"], s["locator"], s["url"]) for s in baseline["meta"]["sources"]}
    assert want and want <= have
    assert all(set(s) == {"cite", "locator", "url", "secondary"} for s in baseline["meta"]["sources"])


def test_baseline_pin_names_a_committed_run_and_the_build_script_reads_it():  # one pin, not `ls | head`
    assert BASELINE.exists()
    assert "data/runs/BASELINE" in (ROOT / "scripts/build-site.sh").read_text()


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
        assert leaf["miles"] == {"value": city["miles_m"]["value"], "source": city["miles_m"]["source"]}
        assert leaf["benchmark"] == {"value": o["benchmark_kusano"]["value"], "source": o["benchmark_kusano"]["source"]}
        assert leaf["observed"]["run_id"] == BASELINE_ID
        cells = results["claims"][f"{rr['city']}.{rr['outcome']}"]
        assert list(leaf["results"]) == [f"{s:g}" for s in spreads]
        for s in spreads:
            r, cell = leaf["results"][f"{s:g}"], cells[f"{s:g}"]
            assert (r["median"], r["interval"], r["p_lt1"], r["p_gt1"], r["mcse"]) == (
                cell["median"], cell["ci95"], cell["p_lt1"], cell["p_gt1"], cell["mcse"])
            assert r["run_id"] == BASELINE_ID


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
            assert c["leaf"]["miles_needed"]["run_id"] == BASELINE_ID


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


def test_results_without_a_status_are_refused(monkeypatch, tmp_path):  # FR-059: only a run that says ok is used
    bad = json.loads(BASELINE.read_text())
    del bad["status"]
    (tmp_path / "r.json").write_text(json.dumps(bad))
    out = tmp_path / "s.json"
    code, err = run(monkeypatch, "--results", str(tmp_path / "r.json"), "--out", str(out))
    assert code != 0 and "status" in err and not out.exists()


def cell(p_lt1, mcse):
    return {"median": 1.0, "ci95": [0.5, 1.5], "p_lt1": p_lt1, "p_gt1": 1 - p_lt1, "mcse": mcse, "ess_i": 1000.0,
            "n_lt1": 1000}


# threshold 0.875 and dyadic numbers keep the boundaries exact in binary floating point
@pytest.mark.parametrize("c, want", [
    (cell(0.96875, 0.0078125), "supported"),  # 0.96875 - 0.015625 >= 0.875
    (cell(0.5, 0.0078125), "unsupported"),  # fails, far from the threshold
    (cell(0.9375, 0.03126), "too close to call"),  # |P(RR<1) - t| = 0.0625 < 2 x MCSE
    (cell(0.0625, 0.03126), "too close to call"),  # |P(RR>1) - t| = 0.0625 < 2 x MCSE: near defeated
    (cell(0.03125, 0.0078125), "defeated"),  # P(RR>1) = 0.96875
])
def test_spread_status_values_end_to_end(monkeypatch, tmp_path, c, want):  # issue #16, literal expectations
    std = [{"standard": "gsn3", "clause": "all", "title": "GSN Community Standard", "relation": "addresses",
            "level": "P"}]  # FR-045: the build wants a reference on every claim
    case = {"G-top": {"text": "Claim.", "supportedBy": "Sn-ev", "x-std": std,
                      "x-rate-ratio": {"city": "phoenix", "outcome": "any_injury"}}, "Sn-ev": {"text": "Evidence."}}
    res = {"run_id": "spread-0001", "status": "ok",
           "params": {"ref": "release", "threshold": 0.875, "spreads": [0, 0.2, 0.4], "mu_sd": 1, "tau_scale": 0.5,
                      "seed": 1},
           "claims": {"phoenix.any_injury": {s: c for s in ("0", "0.2", "0.4")}}}
    (tmp_path / "case.yaml").write_text(yaml.safe_dump(case))
    (tmp_path / "defeaters.yaml").write_text("[]\n")
    (tmp_path / "r.json").write_text(json.dumps(res))
    out = tmp_path / "s.json"
    code, err = run(monkeypatch, "--case", str(tmp_path / "case.yaml"), "--results", str(tmp_path / "r.json"),
                    "--out", str(out))
    assert code == 0, err
    snap = json.loads(out.read_text())
    assert list(SCHEMA.iter_errors(snap)) == []
    assert {r["status"] for r in snap["claims"]["G-top"]["leaf"]["results"].values()} == {want}


# Issue #72: a release build must not publish hand-made fixture rows, and needs a commit and a non-baseline run.
def _release_results(tmp_path, **change):
    res = {**json.loads(BASELINE.read_text()), "run_id": "releaserun01", **change}
    res = {k: v for k, v in res.items() if v is not None}
    p = tmp_path / "r.json"
    p.write_text(json.dumps(res))
    return p


def _assemble(monkeypatch, tmp_path, results, *extra):
    out = tmp_path / "s.json"
    code, err = run(monkeypatch, "--results", str(results), "--out", str(out), *extra)
    return code, err, out


def test_release_assemble_has_no_hand_made_rows(monkeypatch, tmp_path):
    code, err, out = _assemble(monkeypatch, tmp_path, _release_results(tmp_path), "--release", "v1")
    assert code == 0, err
    snap = json.loads(out.read_text())
    assert snap["vru"]["cities"] == {} and snap["vru"]["cities_state"] == "not_available_in_release"
    assert list(SCHEMA.iter_errors(snap)) == []
    text = out.read_text()
    assert "TEST FIXTURE" not in text and "hand-made" not in text and "sgo-fixture" not in text
    assert snap["vru"]["hub"]["groups"]  # the cited hub counts stay


def test_release_assemble_without_commit_sha_exits_non_zero(monkeypatch, tmp_path):
    code, err, out = _assemble(monkeypatch, tmp_path, _release_results(tmp_path, commit_sha=None), "--release", "v1")
    assert code != 0 and "commit_sha" in err and not out.exists()


def test_release_assemble_refuses_the_baseline_run(monkeypatch, tmp_path):
    code, err, out = _assemble(monkeypatch, tmp_path, BASELINE, "--release", "v1")
    assert code != 0 and "baseline" in err and not out.exists()


def test_non_release_assemble_keeps_the_fixture_and_labels_it(baseline):
    assert baseline["vru"]["cities"] and baseline["vru"]["cities_state"] == "test_fixture"
    assert baseline["vru"]["cities"]["Phoenix, AZ"]["fleet_vru_share"]["source"]["cite"].startswith("TEST FIXTURE")
