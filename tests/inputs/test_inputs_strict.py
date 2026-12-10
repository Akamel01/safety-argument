"""S1: strict shape of data/inputs.yaml (review round 1). Through the CLI seam."""
import copy
import subprocess
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[2]
INPUTS = ROOT / "data/inputs.yaml"


def cli(*args):
    return subprocess.run(["uv", "run", "--quiet", "safetycase", *args], cwd=ROOT, capture_output=True, text=True)


def run_mutated(tmp_path, fn):
    d = copy.deepcopy(yaml.safe_load(INPUTS.read_text()))
    fn(d)
    bad = tmp_path / "inputs.yaml"
    bad.write_text(yaml.safe_dump(d))
    return cli("inputs", str(bad))


def miles(d):
    return d["cities"]["phoenix"]["miles_m"]


def count(d):
    return d["cities"]["los_angeles"]["outcomes"]["airbag"]["fleet_count"]


def set_value(cell, v):
    def f(d):
        cell(d)["value"] = v
    return f


def bad_url(d):
    c = miles(d)
    c["source"] = {**c["source"], "url": "http://arxiv.org/abs/2505.01515"}


def unknown_cell(d):
    d["cities"]["phoenix"]["outcomes"]["airbag"]["extra"] = {"value": 1, "source": miles(d)["source"]}


def missing_cell(d):
    del d["cities"]["phoenix"]["outcomes"]["serious"]["benchmark_kusano"]


def missing_outcome(d):
    del d["cities"]["phoenix"]["outcomes"]["airbag"]


def missing_city(d):
    del d["cities"]["los_angeles"]


def bare_number(d):
    d["cities"]["phoenix"]["miles_m"] = 31.159


def bare_scalar(d):
    d["cities"]["phoenix"]["label"] = "Phoenix"


CASES = [
    ("negative", set_value(miles, -1), "cities.phoenix.miles_m"),
    ("nan", set_value(miles, float("nan")), "cities.phoenix.miles_m"),
    ("string", set_value(miles, "abc"), "cities.phoenix.miles_m"),
    ("null", set_value(miles, None), "cities.phoenix.miles_m"),
    ("bool", set_value(count, True), "cities.los_angeles.outcomes.airbag.fleet_count"),
    ("fractional count", set_value(count, 1.5), "cities.los_angeles.outcomes.airbag.fleet_count"),
    ("unknown key", unknown_cell, "cities.phoenix.outcomes.airbag.extra"),
    ("missing cell", missing_cell, "cities.phoenix.outcomes.serious.benchmark_kusano"),
    ("missing outcome", missing_outcome, "cities.phoenix.outcomes.airbag"),
    ("missing city", missing_city, "cities.los_angeles"),
    ("bare number", bare_number, "cities.phoenix.miles_m"),
    ("bare scalar", bare_scalar, "cities.phoenix.label"),
    ("bad url", bad_url, "cities.phoenix.miles_m"),
]


@pytest.mark.parametrize("fn,path", [c[1:] for c in CASES], ids=[c[0] for c in CASES])
def test_malformed_inputs_fail_naming_path(tmp_path, fn, path):
    r = run_mutated(tmp_path, fn)
    assert r.returncode != 0
    assert path in r.stderr


def test_seed_is_sourced_default():
    d = yaml.safe_load(INPUTS.read_text())
    assert d["parameters"]["seed"]["value"] == 20261208
    assert "model-spec" in d["parameters"]["seed"]["source"]["url"]
