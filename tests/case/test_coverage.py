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


NC = "not characterised"


def test_shipped_odd_crosses_city_and_road_type_and_lists_the_rest_as_not_characterised():
    # inputs.yaml lists three cities and one road type; time of day, weather and speed band have no sourced values
    # (no invented bands). Each of the nine rate-ratio evidence elements names a city and surface streets.
    odd = snapshot.assemble(ROOT / "case.yaml", TOY, ROOT / "data/inputs.yaml")["odd"]
    assert odd["dimensions"] == {"city": ["Phoenix", "San Francisco", "Los Angeles"], "road_type": ["surface streets"],
                                 "time_of_day": [], "weather": [], "speed_band": []}
    assert odd["cells"] == [
        {"at": {"city": c, "road_type": "surface streets", "time_of_day": NC, "weather": NC, "speed_band": NC},
         "state": "covered"} for c in ("Phoenix", "San Francisco", "Los Angeles")]
    assert set(odd["sources"]) == {"dimensions", "city", "road_type"}


DIMS = {"city": ["Phoenix", "San Francisco"], "road_type": ["surface streets"], "time_of_day": ["day"],
        "weather": ["clear"], "speed_band": ["low"]}


def states(dims, evidence):
    return [(c["at"]["city"], c["state"]) for c in coverage.odd_cells(dims, evidence)]


def test_cell_is_covered_only_when_evidence_names_every_dimension_value():
    full = {"city": "Phoenix", "road type": "Surface Streets", "time of day": "day", "weather": "clear",
            "speed band": "low"}
    assert states(DIMS, [full]) == [("Phoenix", "covered"), ("San Francisco", "gap")]
    assert states(DIMS, [{"city": "Phoenix"}]) == [("Phoenix", "gap"), ("San Francisco", "gap")]  # no wildcard
    assert states(DIMS, [{"city": "Tokyo", "road type": "surface streets"}])[0][1] == "gap"
    assert states(DIMS, []) == [("Phoenix", "gap"), ("San Francisco", "gap")]


def test_dimension_without_values_is_not_crossed_and_marked_in_every_cell():
    dims = {**DIMS, "weather": [], "speed_band": [], "time_of_day": []}
    cells = coverage.odd_cells(dims, [{"city": "Phoenix", "road type": "surface streets"}])
    assert cells[0] == {"at": {"city": "Phoenix", "road_type": "surface streets", "time_of_day": NC, "weather": NC,
                               "speed_band": NC}, "state": "covered"}
    assert len(cells) == 2
