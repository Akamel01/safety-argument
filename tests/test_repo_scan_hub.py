"""S1: best-effort hub header scan and gate wiring (review round 1, FR-019)."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_scan_flags_hub_header_in_any_extension(tmp_path):
    (tmp_path / "data").mkdir()
    (tmp_path / "data/export.txt").write_text("Location,Waymo Rider-Only Miles,Benchmark Crash Rate,Injury Count\n1,2,3,4\n")
    r = subprocess.run([sys.executable, "-I", str(ROOT / "scripts/check_no_hub_csv.py"), str(tmp_path)],
                       capture_output=True, text=True)
    assert r.returncode != 0
    assert "export.txt" in r.stdout


def test_gate_full_runs_the_scan():
    assert "check_no_hub_csv.py" in (ROOT / "scripts/gate.sh").read_text()
