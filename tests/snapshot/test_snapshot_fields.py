"""Issues #79, #80: `meta.diagnostics` and the per-claim `undeveloped` flag, both decided by `assemble`.

Expected values are read from the results file, the constants module or docs/model-spec.md, never typed here."""
import json
import re
from pathlib import Path

import pytest
import yaml
from jsonschema import Draft202012Validator

from safetycase import snapshot
from safetycase.case import loader
from safetycase.model import constants

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = Draft202012Validator(json.loads((ROOT / "schema/snapshot.schema.json").read_text()))
BASELINE = ROOT / f"data/runs/{(ROOT / 'data/runs/BASELINE').read_text().strip()}.json"
TOY = ROOT / "tests/fixtures/toy-results.json"
INPUTS = ROOT / "data/inputs.yaml"
STD = [{"standard": "gsn3", "clause": "all", "title": "GSN Community Standard", "relation": "addresses", "level": "P"}]


def build(results=BASELINE, case=None):
    return snapshot.assemble(case or ROOT / "case.yaml", results, INPUTS)


@pytest.fixture(scope="module")
def snap():
    return build()


@pytest.fixture(scope="module")
def run():
    return json.loads(BASELINE.read_text())


# --- #79: meta.diagnostics -------------------------------------------------------------------------------------

def test_sampler_settings_come_from_the_results_and_params(snap, run):
    s = snap["meta"]["diagnostics"]["sampler"]
    keys = ("chains", "tune", "draws", "target_accept", "retry_target_accept")
    assert s == {**{k: run["diagnostics"]["sampler"][k] for k in keys}, "seed": run["params"]["seed"]}


def test_per_fit_summary_is_carried_from_the_results(snap, run):
    fits = snap["meta"]["diagnostics"]["fits"]
    assert set(fits) == set(run["diagnostics"]["fits"])
    for key, f in fits.items():
        src = run["diagnostics"]["fits"][key]
        assert f == {k: src[k] for k in ("rhat_max", "ess_bulk_min", "ess_tail_min", "divergences", "retried")}


def test_thresholds_are_the_constants_and_the_spec_cites_them(snap):
    t = snap["meta"]["diagnostics"]["thresholds"]
    assert t == {"rhat_max": constants.RHAT_MAX, "ess_bulk_min": constants.ESS_MIN, "ess_tail_min": constants.ESS_MIN,
                 "divergences_max": constants.DIVERGENCES_MAX}
    spec = (ROOT / "docs/model-spec.md").read_text()
    assert "safetycase/model/constants.py" in spec  # the spec names the one place the values live
    assert f"below {constants.RHAT_MAX}" in spec and f"above {constants.ESS_MIN}" in spec
    assert f"`target_accept` {constants.TARGET_ACCEPT}" in spec
    assert f"`target_accept` {constants.RETRY_TARGET_ACCEPT}" in spec
    assert re.search(rf"{constants.CHAINS} chains", spec)
    assert f"{constants.TUNE:,} tuning steps" in spec and f"{constants.DRAWS:,} draws" in spec
    assert constants.DIVERGENCES_MAX == 0 and "Zero divergences" in spec


def test_results_without_diagnostics_give_thresholds_only(tmp_path):
    res = {k: v for k, v in json.loads(TOY.read_text()).items() if k != "diagnostics"}
    (tmp_path / "r.json").write_text(json.dumps(res))
    assert set(build(tmp_path / "r.json")["meta"]["diagnostics"]) == {"thresholds"}


def test_a_fit_missing_a_key_drops_the_per_fit_summary(tmp_path):
    res = json.loads(TOY.read_text())
    del res["diagnostics"]["fits"]["airbag@0.2"]["rhat_max"]
    (tmp_path / "r.json").write_text(json.dumps(res))
    d = build(tmp_path / "r.json")["meta"]["diagnostics"]
    assert "fits" not in d and "sampler" in d


def test_output_with_diagnostics_validates(snap):
    assert list(SCHEMA.iter_errors(snap)) == []


@pytest.mark.parametrize("where, key, bad", [
    ("thresholds", "rhat_max", "1.01"),
    ("sampler", "chains", 0),
    ("fits", "retried", "yes"),
])
def test_schema_rejects_bad_diagnostics(snap, where, key, bad):
    s = json.loads(json.dumps(snap))
    d = s["meta"]["diagnostics"]
    node = next(iter(d[where].values())) if where == "fits" else d[where]
    node[key] = bad
    assert list(SCHEMA.iter_errors(s)) != []


# --- #80: claims.<id>.undeveloped ------------------------------------------------------------------------------

def test_flag_is_true_for_every_claim_the_case_flags(snap):
    case, _ = loader.load(ROOT)
    ids = [i for i, e in case.items() if i.startswith("G") and e.get("undeveloped")]
    assert ids, "the shipped case has flagged claims"
    for i in ids:
        assert snap["claims"][i]["undeveloped"] is True


def test_a_claim_supported_only_by_an_undeveloped_strategy_is_flagged(snap):
    """G-monitor is not flagged in case.yaml; its only support, S-monitor, is. Assemble decides, not the UI."""
    case, _ = loader.load(ROOT)
    assert not case["G-monitor"].get("undeveloped") and case["S-monitor"]["undeveloped"] is True
    assert snap["claims"]["G-monitor"]["undeveloped"] is True


def test_developed_claims_carry_no_flag(snap):
    developed = [c for c in snap["claims"].values() if not c.get("undeveloped")]
    assert developed and all("undeveloped" not in c for c in developed)
    assert "undeveloped" not in snap["claims"]["G-top"]  # developed, though some branches under it are not


def test_flag_propagates_up_only_when_every_support_is_undeveloped(tmp_path):
    case = {
        "G-top": {"text": "Top.", "supportedBy": ["S-a", "S-b"], "x-std": STD},
        "S-a": {"text": "Argue a.", "supportedBy": ["G-und", "G-dev"], "x-cae-block": "decomposition", "x-std": STD},
        "S-b": {"text": "Argue b.", "supportedBy": "G-und2", "x-cae-block": "decomposition", "x-std": STD},
        "G-und": {"text": "Und.", "undeveloped": True, "x-std": STD},
        "G-dev": {"text": "Dev.", "supportedBy": "Sn-e", "x-std": STD},
        "G-und2": {"text": "Und2.", "supportedBy": "S-c", "x-std": STD},
        "S-c": {"text": "Argue c.", "undeveloped": True, "x-cae-block": "decomposition", "x-std": STD},
        "Sn-e": {"text": "Evidence."},
    }
    (tmp_path / "case.yaml").write_text(yaml.safe_dump(case))
    (tmp_path / "defeaters.yaml").write_text("[]\n")
    s = build(TOY, tmp_path / "case.yaml")
    assert {i for i, c in s["claims"].items() if c.get("undeveloped")} == {"G-und", "G-und2"}
    assert list(SCHEMA.iter_errors(s)) == []


@pytest.mark.parametrize("bad", [False, "true"])
def test_schema_rejects_a_false_or_non_boolean_flag(snap, bad):
    s = json.loads(json.dumps(snap))
    s["claims"]["G-monitor"]["undeveloped"] = bad
    assert list(SCHEMA.iter_errors(s)) != []
