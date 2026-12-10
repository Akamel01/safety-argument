"""S1 T053: the pinned `gsn2x -c` command (research/09, v4.3.1) on the shipped case: zero errors."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]

pytestmark = pytest.mark.gsn2x


def test_gsn2x_accepts_the_shipped_case():
    if not shutil.which("gsn2x") and not os.environ.get("CI"):
        pytest.skip("gsn2x not installed (the full gate and CI have it)")
    r = subprocess.run(["gsn2x", "-c", "case.yaml"], cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert "error" not in (r.stdout + r.stderr).lower()
