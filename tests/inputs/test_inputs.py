"""S1: every input value carries a source (T055, FR-012). Through the CLI seam."""
import subprocess
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
INPUTS = ROOT / "data/inputs.yaml"
OUTCOMES = ("any_injury", "airbag", "serious")
CITIES = ("phoenix", "san_francisco", "los_angeles")


def cli(*args):
    return subprocess.run(["uv", "run", "--quiet", "safetycase", *args], cwd=ROOT, capture_output=True, text=True)


def test_committed_inputs_validate():
    r = cli("inputs", "data/inputs.yaml")
    assert r.returncode == 0, r.stderr


def test_value_without_source_exits_nonzero_naming_path(tmp_path):
    d = yaml.safe_load(INPUTS.read_text())
    del d["cities"]["phoenix"]["miles_m"]["source"]
    bad = tmp_path / "inputs.yaml"
    bad.write_text(yaml.safe_dump(d))
    r = cli("inputs", str(bad))
    assert r.returncode != 0
    assert "cities.phoenix.miles_m" in r.stderr


def test_source_missing_a_field_exits_nonzero_naming_path(tmp_path):
    d = yaml.safe_load(INPUTS.read_text())
    fc = d["cities"]["san_francisco"]["outcomes"]["serious"]["fleet_count"]
    fc["source"] = {k: v for k, v in fc["source"].items() if k != "url"}  # the shared anchor stays intact
    bad = tmp_path / "inputs.yaml"
    bad.write_text(yaml.safe_dump(d))
    r = cli("inputs", str(bad))
    assert r.returncode != 0
    assert "cities.san_francisco.outcomes.serious.fleet_count" in r.stderr


def test_published_values_match_research():
    """Values from research/06 and 07; guards against typos."""
    d = yaml.safe_load(INPUTS.read_text())
    c = d["cities"]
    assert [c[k]["miles_m"]["value"] for k in CITIES] == [31.159, 18.260, 6.448]

    def col(field):
        return {k: [c[k]["outcomes"][o][field]["value"] for o in OUTCOMES] for k in CITIES}

    assert col("fleet_count") == {"phoenix": [24, 8, 0], "san_francisco": [16, 7, 2], "los_angeles": [8, 2, 0]}
    assert col("benchmark_kusano") == {
        "phoenix": [2.09, 1.42, 0.12], "san_francisco": [8.02, 2.31, 0.46], "los_angeles": [2.37, 1.18, 0.14]}
    assert col("benchmark_scanlon_static") == {
        "phoenix": [1.81, 1.32, 0.10], "san_francisco": [5.82, 1.79, 0.31], "los_angeles": [2.26, 1.17, 0.15]}
    obs = {k: c[k]["outcomes"]["any_injury"]["benchmark_scanlon_static_observed"]["value"] for k in CITIES}
    assert obs == {"phoenix": 1.24, "san_francisco": 3.98, "los_angeles": 1.54}
    h = d["vru_hub"]
    got = [(h[t]["benchmark"]["value"], h[t]["fleet"]["value"]) for t in ("pedestrian", "cyclist", "motorcycle")]
    assert got == [(93, 7), (65, 9), (43, 8)]
