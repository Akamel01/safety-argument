"""S1 walking skeleton: check and assemble on the toy case (T001)."""
import json
import subprocess
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "tests/fixtures/toy-results.json"


def cli(*args):
    return subprocess.run(
        ["uv", "run", "--quiet", "safetycase", *args],
        cwd=ROOT, capture_output=True, text=True,
    )


def test_check_toy_case_exits_zero():
    assert cli("check", "case.yaml").returncode == 0


def test_assemble_writes_minimal_snapshot(tmp_path):
    out = tmp_path / "snapshot.json"
    r = cli("assemble", "--results", str(RESULTS), "--out", str(out))
    assert r.returncode == 0, r.stderr
    snap = json.loads(out.read_text())
    assert snap["meta"]["run_id"] == "toy-0001"
    case = yaml.safe_load((ROOT / "case.yaml").read_text())
    assert sorted(e["id"] for e in snap["elements"]) == sorted(case)  # every case element (T051: the shipped case)
    # ticket 13: claims carry statuses; the shipped case has undeveloped branches, so the top claim is unsupported
    assert snap["claims"]["G-top"] == {"status": "unsupported"}
    assert sorted(snap["claims"]) == sorted(i for i in case if i.startswith("G-"))
    assert set(snap["standards"]) == {"catalogue", "refs", "matrices", "notice"}  # ticket 25 fills it
    assert set(snap["branches"]) == {"G-arch", "G-behav", "G-inservice", "G-monitor"} and len(snap["ledger"]) == 3


def test_assemble_missing_results_fails(tmp_path):
    r = cli("assemble", "--results", str(tmp_path / "nope.json"), "--out", str(tmp_path / "s.json"))
    assert r.returncode != 0
    assert not (tmp_path / "s.json").exists()


def test_unknown_id_prefix_is_a_clean_error(tmp_path):
    case = tmp_path / "case.yaml"
    case.write_text("X-bad:\n  text: no GSN prefix\n")
    r = cli("assemble", "--case", str(case), "--results", str(RESULTS), "--out", str(tmp_path / "s.json"))
    assert r.returncode == 1
    assert "X-bad" in r.stderr and "Traceback" not in r.stderr


def test_diff_not_implemented():
    r = cli("diff")
    assert r.returncode == 2 and "not implemented" in r.stdout
