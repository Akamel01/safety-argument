"""S1 T199: gsn2x accepts structured x- values (x-std, x-odd, x-rate-ratio). If it does not, the T197 stripped export is needed."""
import os
import shutil
import subprocess
from pathlib import Path

import pytest

FIXTURE = Path(__file__).resolve().parents[1] / "fixtures/case/structured-x.yaml"

pytestmark = pytest.mark.gsn2x


def test_gsn2x_accepts_structured_x_values():
    if not shutil.which("gsn2x") and not os.environ.get("CI"):
        pytest.skip("gsn2x not installed (the full gate and CI have it)")
    r = subprocess.run(["gsn2x", "-c", str(FIXTURE)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert "error" not in (r.stdout + r.stderr).lower()
