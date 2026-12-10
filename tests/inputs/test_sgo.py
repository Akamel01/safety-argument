"""S1: SGO fixture de-duplication and VRU shares (T055, FR-018). Through the CLI seam."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def cli(*args):
    return subprocess.run(["uv", "run", "--quiet", "safetycase", *args], cwd=ROOT, capture_output=True, text=True)


def vru():
    r = cli("sgo")
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout)


def test_per_city_share_dedupes_by_incident_keeping_highest_version():
    pc = vru()["per_city"]
    # SF: incident A has v1 (car) and v2 (cyclist); keep v2. A, B (pedestrian), G (car): 2 of 3.
    assert (pc["San Francisco, CA"]["vru"], pc["San Francisco, CA"]["incidents"]) == (2, 3)
    # Phoenix: incident D is also reported by another entity; only the fleet's report counts. C (SUV), D (cyclist).
    assert (pc["Phoenix, AZ"]["vru"], pc["Phoenix, AZ"]["incidents"]) == (1, 2)
    assert (pc["Los Angeles, CA"]["vru"], pc["Los Angeles, CA"]["incidents"]) == (1, 2)
    assert (pc["Austin, TX"]["vru"], pc["Austin, TX"]["incidents"]) == (0, 1)
    assert pc["San Francisco, CA"]["share"] == round(2 / 3, 4)


def test_every_value_has_a_source():
    v = vru()
    for city in v["per_city"].values():
        assert {"cite", "locator", "url"} <= set(city["source"])
    for t in ("pedestrian", "cyclist", "motorcycle"):
        for side in ("benchmark", "fleet"):
            assert {"cite", "locator", "url"} <= set(v["all_locations"][t][side]["source"])
    assert v["all_locations"]["pedestrian"]["benchmark"]["value"] == 93


def test_fixture_is_marked_as_test_data():
    assert "TEST FIXTURE" in (ROOT / "data/sgo-fixture.csv").read_text().splitlines()[0]
    assert "TEST FIXTURE" in vru()["per_city"]["Phoenix, AZ"]["source"]["cite"]
