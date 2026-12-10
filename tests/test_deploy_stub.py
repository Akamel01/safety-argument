"""S2 integration: the hash the stub deploy records equals sha256 of the served snapshot.json (T010)."""
import hashlib
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def stub(out):
    return subprocess.run(
        [str(ROOT / "deploy/stub-deploy.sh"), str(out)],
        env={**os.environ, "SAFETY_DEPLOY_CMD": "true"},
        capture_output=True, text=True,
    )


def test_stub_deploy_hash_matches_served_snapshot(tmp_path):
    (tmp_path / "index.html").write_text("<html></html>")
    (tmp_path / "snapshot.json").write_text('{"meta": {"run_id": "toy-0001"}}\n')
    r = stub(tmp_path)
    assert r.returncode == 0, r.stderr
    want = hashlib.sha256((tmp_path / "snapshot.json").read_bytes()).hexdigest()
    assert r.stdout.strip().splitlines()[-1] == want


def test_stub_deploy_fails_without_snapshot(tmp_path):
    assert stub(tmp_path).returncode != 0
