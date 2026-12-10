"""Gate behaviour (S1): a failing step fails the gate; GATE_SKIP is refused in CI; osv_gate severity filter."""
import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def fake_bin(tmp_path, **scripts):
    """A PATH directory of stub executables: name -> shell body."""
    d = tmp_path / "bin"
    d.mkdir(exist_ok=True)
    for name, body in scripts.items():
        f = d / name
        f.write_text(f"#!/bin/sh\n{body}\n")
        f.chmod(0o755)
    return {**os.environ, "PATH": f"{d}:{os.environ['PATH']}"}


def gate(env, *args):
    env = {k: v for k, v in env.items() if k not in ("CI", "GATE_SKIP")} | env.get("_extra", {})
    return subprocess.run([str(ROOT / "scripts/gate.sh"), *args], env=env, capture_output=True, text=True, check=False)


def test_failing_step_fails_gate(tmp_path):
    env = fake_bin(tmp_path, uv="exit 1", npm="exit 0")
    r = gate(env, "fast")
    assert r.returncode == 1
    assert "-- ruff: exit 1" in r.stdout and "GATE fast FAILED" in r.stdout
    assert "-- tsc: exit 0" in r.stdout  # later steps still ran and reported


def test_gate_skip_refused_in_ci(tmp_path):
    env = fake_bin(tmp_path, uv="exit 0", npm="exit 0") | {"CI": "true", "GATE_SKIP": "gsn2x"}
    r = subprocess.run([str(ROOT / "scripts/gate.sh"), "fast"], env=env, capture_output=True, text=True, check=False)
    assert r.returncode == 2
    assert "GATE_SKIP" in r.stderr


def osv(tmp_path, results):
    fixture = tmp_path / "osv.json"
    fixture.write_text(json.dumps({"results": results}))
    env = fake_bin(tmp_path, **{"osv-scanner": f"cat {fixture}; exit 1"})
    return subprocess.run(
        ["python3", "-I", str(ROOT / "scripts/osv_gate.py")],
        env=env, cwd=ROOT, capture_output=True, text=True, check=False,
    )


def finding(sev):
    group = {"ids": ["GHSA-x"]} | ({"max_severity": sev} if sev is not None else {})
    return [{"packages": [{"package": {"name": "pkg"}, "groups": [group]}]}]


def test_osv_high_fails(tmp_path):
    assert osv(tmp_path, finding("7.5")).returncode == 1


def test_osv_unscored_fails(tmp_path):
    assert osv(tmp_path, finding(None)).returncode == 1


def test_osv_medium_and_clean_pass(tmp_path):
    assert osv(tmp_path, finding("5.3")).returncode == 0
    assert osv(tmp_path, []).returncode == 0
