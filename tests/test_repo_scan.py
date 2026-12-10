"""S1: no Waymo hub CSV in the repository; the build reads figures only from data/inputs.yaml (T055, FR-019)."""
import re
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]


def scan(root):
    return subprocess.run([sys.executable, "-I", str(ROOT / "scripts/check_no_hub_csv.py"), str(root)],
                          capture_output=True, text=True)


def test_repository_has_no_hub_csv():
    r = scan(ROOT)
    assert r.returncode == 0, r.stdout + r.stderr


def test_scan_flags_a_stray_csv(tmp_path):
    (tmp_path / "data").mkdir()
    (tmp_path / "data/waymo-hub.csv").write_text("a,b\n1,2\n")
    r = scan(tmp_path)
    assert r.returncode != 0
    assert "waymo-hub.csv" in r.stdout + r.stderr


def test_scan_flags_csv_in_web_out(tmp_path):
    (tmp_path / "web/out").mkdir(parents=True)
    (tmp_path / "web/out/x.csv").write_text("a\n")
    assert scan(tmp_path).returncode != 0


def test_scan_flags_standard_text_in_snapshot(tmp_path):
    (tmp_path / "snapshots").mkdir()
    (tmp_path / "snapshots/r.json").write_text('{"standards": {"x": {"clause_text": "paywalled"}}}')
    assert scan(tmp_path).returncode != 0


def test_figures_are_not_hardcoded_outside_inputs():
    d = yaml.safe_load((ROOT / "data/inputs.yaml").read_text())
    figures = {str(c["miles_m"]["value"]) for c in d["cities"].values()}
    pat = re.compile("|".join(re.escape(f) for f in figures))
    for py in (ROOT / "safetycase").rglob("*.py"):
        assert not pat.search(py.read_text()), f"{py} hardcodes a mileage figure"
