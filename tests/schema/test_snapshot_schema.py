"""S1 snapshot schema contract (T019): the valid fixture passes, one mutation per invariant fails."""
import copy
import json
import subprocess
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[2]
FIX = ROOT / "tests/fixtures"
SCHEMA = json.loads((ROOT / "schema/snapshot.schema.json").read_text())
V = Draft202012Validator(SCHEMA)


def load(name):
    return json.loads((FIX / f"snapshot.{name}.json").read_text())


def errors(snap):
    return list(V.iter_errors(snap))


def test_schema_is_valid_2020_12():
    Draft202012Validator.check_schema(SCHEMA)


@pytest.mark.parametrize("name", ["full", "empty", "partial"])
def test_fixtures_valid(name):
    assert errors(load(name)) == []


def test_assemble_stub_output_valid(tmp_path):
    out = tmp_path / "s.json"
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "assemble", "--results", str(FIX / "toy-results.json"),
                        "--out", str(out)], cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert errors(json.loads(out.read_text())) == []


def first_leaf(s):
    return next(c for c in s["claims"].values() if "leaf" in c)


def first_nonleaf(s):
    return next(c for c in s["claims"].values() if "leaf" not in c)


def strategy(s):
    return next(e for e in s["elements"] if e["type"] == "strategy")


def secondary_row(s):
    return next(r for st in s["standards"]["matrices"].values() for r in st["rows"] if r["level"] == "SECONDARY")


def add_prob(s):
    first_nonleaf(s)["probability"] = 0.9


def add_score(s):
    first_nonleaf(s)["score"] = 3


def add_conf(s):
    first_nonleaf(s)["confidence"] = 0.5


def leaf_claim_level_prob(s):  # leaf numbers live inside `leaf`; none beside it
    first_leaf(s)["probability"] = 0.9


def no_source(s):
    del first_leaf(s)["leaf"]["benchmark"]["source"]


def no_run_id(s):
    r = next(iter(first_leaf(s)["leaf"]["results"].values()))
    del r["run_id"]


def no_cae(s):
    del strategy(s)["x-cae-block"]


def bad_cae(s):
    strategy(s)["x-cae-block"] = "induction"


def ref_no_level(s):
    del next(e for e in s["elements"] if e.get("x-std"))["x-std"][0]["level"]


def refs_no_level(s):
    del s["standards"]["refs"][0]["level"]


def secondary_null_source(s):
    secondary_row(s)["source"] = None


def clause_text(s):
    next(iter(s["standards"]["catalogue"].values()))["clause_text"] = "The developer shall ..."


def row_clause_text(s):
    secondary_row(s)["text"] = "The developer shall ..."


def conforms(s):
    s["elements"][0]["text"] = "The fleet conforms to UL 4600."


def compliant(s):
    s["standards"]["notice"] = "Compliant with ISO 26262."


def branch_no_warning(s):
    b = next(iter(s["branches"].values()))
    b.update(m=0, n=0)
    b.pop("warning", None)


def no_params(s):
    del s["meta"]["params"]


def no_vru(s):
    del s["vru"]


def bad_defeater_status(s):
    s["ledger"][0]["status"] = "pending"


def empty_reason(s):
    s["ledger"][0]["reason"] = ""


def bad_relation(s):
    s["standards"]["refs"][0]["relation"] = "meets"


def partial_params(s):
    s["meta"]["params"] = {"seed": 1}  # run_id is set: all six params required


def no_ess(s):
    del next(iter(first_leaf(s)["leaf"]["results"].values()))["ess_i"]


def no_n_lt1(s):
    del next(iter(first_leaf(s)["leaf"]["results"].values()))["n_lt1"]


def zero_ess(s):
    next(iter(first_leaf(s)["leaf"]["results"].values()))["ess_i"] = 0


def no_spread_status(s):  # the viewer never derives a spread's status
    del next(iter(first_leaf(s)["leaf"]["results"].values()))["status"]


def bad_spread_status(s):
    next(iter(first_leaf(s)["leaf"]["results"].values()))["status"] = "failing"


def coverage_odd(s):
    s["coverage"]["odd"] = {}


def conforms_caps(s):
    s["elements"][0]["text"] = "The fleet Conforms To UL 4600."


def compliant_upper(s):
    s["standards"]["notice"] = "COMPLIANT WITH ISO 26262."


INVALID = [no_spread_status, bad_spread_status,
           partial_params, no_ess, no_n_lt1, zero_ess, coverage_odd, conforms_caps, compliant_upper,
           add_prob, add_score, add_conf, leaf_claim_level_prob, no_source, no_run_id, no_cae, bad_cae,
           ref_no_level, refs_no_level, secondary_null_source, clause_text, row_clause_text, conforms, compliant,
           branch_no_warning, no_params, no_vru, bad_defeater_status, empty_reason, bad_relation]


@pytest.mark.parametrize("mutate", INVALID, ids=lambda f: f.__name__)
def test_invalid(mutate):
    snap = copy.deepcopy(load("full"))
    mutate(snap)
    assert errors(snap), f"{mutate.__name__} should fail validation"


def test_full_fixture_covers_contract():
    s = load("full")
    rr = [c for c in s["claims"].values() if "leaf" in c]
    assert len(rr) == 9
    assert {"supported", "unsupported", "defeated"} <= {c["status"] for c in rr}
    assert {d["status"] for d in s["ledger"]} == {"eliminated", "open", "residual"}
    assert {r["level"] for st in s["standards"]["matrices"].values() for r in st["rows"]} >= {"TOC", "SECONDARY"}
    assert s["meta"]["run_id"] == "fixture-0001"


def test_empty_params_only_without_run():
    assert errors(load("empty")) == []  # run_id null, params {}
    s = load("empty")
    s["meta"]["run_id"] = "x-1"
    assert errors(s)


NOTE = "met under the single-city estimate; pooling across cities keeps it unsupported"


def test_miles_note_accepts_only_the_one_string():
    s = load("full")
    first_leaf(s)["leaf"]["miles_note"] = NOTE
    assert errors(s) == []
    first_leaf(s)["leaf"]["miles_note"] = "something else"
    assert errors(s) != []
