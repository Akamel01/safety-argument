"""S1 T093: Baconian m|n per branch (FR-022, FR-023, FR-026), through `snapshot.assemble`."""
import json
from pathlib import Path

import pytest
from status_fixtures import SNAPSHOT_V, results, run_assemble

from safetycase import snapshot

ROOT = Path(__file__).resolve().parents[2]
TOY = ROOT / "tests/fixtures/toy-results.json"


def case():
    """Root, one strategy, three branch claims; G-b has a sub-claim so a defeater on it counts for G-b."""
    return {"G-top": {"text": "Top.", "supportedBy": "S-top"},
            "S-top": {"text": "Split.", "x-cae-block": "decomposition", "supportedBy": ["G-a", "G-b", "G-c"]},
            "G-a": {"text": "A.", "undeveloped": True},
            "G-b": {"text": "B.", "supportedBy": "S-b", "inContextOf": "C-b"},
            "S-b": {"text": "Split.", "x-cae-block": "decomposition", "supportedBy": "G-b1"},
            "G-b1": {"text": "B1.", "supportedBy": "Sn-b1"}, "Sn-b1": {"text": "Ev."},
            "C-b": {"text": "Context of B."},
            "G-c": {"text": "C.", "undeveloped": True}}


def d(i, target, status):
    return {"id": i, "type": "rebutting", "target": target, "status": status, "reason": "Why."}


def branches(tmp_path, defeaters):
    r, out = run_assemble(tmp_path, case(), results(), defeaters)
    assert r.returncode == 0, r.stderr
    snap = json.loads(out.read_text())
    assert list(SNAPSHOT_V.iter_errors(snap)) == []
    return snap["branches"]


def test_m_n_open_residual_and_coverage(tmp_path):
    b = branches(tmp_path, [d("D-1", "G-b", "eliminated"), d("D-2", "G-b1", "open"), d("D-3", "Sn-b1", "residual"),
                            d("D-4", "G-c", "eliminated")])
    assert b["G-b"] == {"m": 1, "n": 3, "open": ["D-2"], "residual": ["D-3"], "coverage": pytest.approx(1 / 3)}
    assert b["G-c"] == {"m": 1, "n": 1, "open": [], "residual": [], "coverage": 1.0}


def test_no_defeaters_is_0_0_with_warning_and_na_coverage(tmp_path):
    b = branches(tmp_path, [d("D-1", "G-b", "open")])
    assert b["G-a"] == {"m": 0, "n": 0, "open": [], "residual": [], "coverage": "n/a",
                        "warning": "no defeaters identified"}


def test_only_branches_are_keyed_not_root_or_inner_claims(tmp_path):
    assert set(branches(tmp_path, [])) == {"G-a", "G-b", "G-c"}


def test_defeater_on_a_branch_context_element_counts_for_that_branch(tmp_path):
    b = branches(tmp_path, [d("D-1", "C-b", "residual")])
    assert b["G-b"] == {"m": 0, "n": 1, "open": [], "residual": ["D-1"], "coverage": 0.0}


def test_defeater_on_root_is_in_no_branch(tmp_path):
    assert all(v["n"] == 0 for v in branches(tmp_path, [d("D-1", "G-top", "open")]).values())


def test_no_confidence_field_on_any_claim():
    snap = snapshot.assemble(ROOT / "case.yaml", TOY, ROOT / "data/inputs.yaml")
    for c in snap["claims"].values():
        assert not {"m", "n", "confidence", "score", "probability"} & set(c)


# Hand-checked against case.yaml and defeaters.yaml: D-negligent-driving (open) targets G-behav; the two residual
# defeaters target S-inservice and G-inservice, both inside the in-service branch; arch and monitor have none.
def test_shipped_case_m_n():
    b = snapshot.assemble(ROOT / "case.yaml", TOY, ROOT / "data/inputs.yaml")["branches"]
    assert b == {
        "G-arch": {"m": 0, "n": 0, "open": [], "residual": [], "coverage": "n/a", "warning": "no defeaters identified"},
        "G-behav": {"m": 0, "n": 1, "open": ["D-negligent-driving"], "residual": [], "coverage": 0.0},
        "G-inservice": {"m": 0, "n": 2, "open": [], "residual": ["D-benchmark-like-for-like", "D-vru-risk-transfer"],
                        "coverage": 0.0},
        "G-monitor": {"m": 0, "n": 0, "open": [], "residual": [], "coverage": "n/a",
                      "warning": "no defeaters identified"}}
