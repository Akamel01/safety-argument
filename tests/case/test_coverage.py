"""S1 T093: argument coverage (FR-024) and the ODD matrix (FR-025)."""
import json
from pathlib import Path

from status_fixtures import SNAPSHOT_V, results, run_assemble

from safetycase import snapshot
from safetycase.case import coverage

ROOT = Path(__file__).resolve().parents[2]
TOY = ROOT / "tests/fixtures/toy-results.json"


def snap(tmp_path, case):
    r, out = run_assemble(tmp_path, case, results())
    assert r.returncode == 0, r.stderr
    s = json.loads(out.read_text())
    assert list(SNAPSHOT_V.iter_errors(s)) == []
    return s


def tree():
    return {"G-top": {"text": "Top.", "supportedBy": "S-top"},
            "S-top": {"text": "Split.", "x-cae-block": "decomposition", "supportedBy": ["G-1", "G-2", "G-3"]},
            "G-1": {"text": "One.", "supportedBy": "Sn-1"}, "Sn-1": {"text": "Ev."},
            "G-2": {"text": "Two.", "supportedBy": "S-2"},
            "S-2": {"text": "Split.", "x-cae-block": "decomposition", "supportedBy": "G-2a"},
            "G-2a": {"text": "Two a.", "supportedBy": "Sn-2a"}, "Sn-2a": {"text": "Ev."},
            "G-3": {"text": "Three.", "undeveloped": True}}


def test_argument_coverage_counts_undeveloped_leaves_in_denominator(tmp_path):
    # leaves: G-1, G-2a, G-3 (G-2 is not a leaf); evidence on two of three
    assert snap(tmp_path, tree())["coverage"]["argument"] == {"covered": 2, "total": 3, "ratio": 2 / 3}


def test_argument_coverage_ignores_claim_status(tmp_path):
    s = snap(tmp_path, tree())
    assert s["claims"]["G-1"]["status"] == "supported" and s["coverage"]["argument"]["covered"] == 2


def test_shipped_argument_coverage():
    # leaves: nine rate-ratio claims (each with evidence), undeveloped G-arch and G-behav, and G-monitor (its only
    # strategy is undeveloped and has no claims): 9 of 12
    c = snapshot.assemble(ROOT / "case.yaml", TOY, ROOT / "data/inputs.yaml")["coverage"]
    assert c["argument"] == {"covered": 9, "total": 12, "ratio": 0.75}


def test_shipped_odd_has_no_cells_while_dimensions_lack_values():
    # inputs.yaml lists three cities and one road type and no values for time of day, weather or speed band
    # (no invented bands), so there is nothing to cross: dimensions are listed, cells are empty.
    odd = snapshot.assemble(ROOT / "case.yaml", TOY, ROOT / "data/inputs.yaml")["odd"]
    assert odd["dimensions"] == {"city": ["Phoenix", "San Francisco", "Los Angeles"], "road_type": ["surface streets"],
                                 "time_of_day": [], "weather": [], "speed_band": []}
    assert odd["cells"] == []


def test_odd_cells_from_a_full_matrix():
    dims = {"city": ["Phoenix", "San Francisco"], "road_type": ["surface streets"], "time_of_day": ["day"],
            "weather": ["clear"], "speed_band": ["low"]}
    cells = coverage.odd_cells(dims, [{"city": "Phoenix"}, {"road type": "Surface Streets", "city": "Phoenix"}])
    assert [(c["at"]["city"], c["state"]) for c in cells] == [("Phoenix", "covered"), ("San Francisco", "gap")]
    assert coverage.odd_cells(dims, [])[0]["state"] == "gap"
    # evidence naming a value the matrix lacks covers nothing
    assert coverage.odd_cells(dims, [{"city": "Tokyo"}])[0]["state"] == "gap"
