"""S2 integration: the hash the stub deploy records equals sha256 of the served snapshot.json (T010)."""
import hashlib
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def stub(out, cmd="true"):
    return subprocess.run(
        [str(ROOT / "deploy/stub-deploy.sh"), str(out)],
        env={**os.environ, "SAFETY_DEPLOY_CMD": cmd},
        capture_output=True, text=True,
    )


def test_stub_deploy_hash_matches_served_snapshot(tmp_path):
    src = tmp_path / "out"
    src.mkdir()
    (src / "index.html").write_text("<html></html>")
    (src / "snapshot.json").write_text('{"meta": {"run_id": "toy-0001"}}\n')
    served = tmp_path / "served"
    # the "deploy" captures what it is handed and, like a bad build step, alters the snapshot first
    r = stub(src, cmd=f'echo tampered >> snapshot.json; cp -R "$1" {served}')
    assert r.returncode == 0, r.stderr
    # hash computed here from the artefact the deploy received, not from the source file
    want = hashlib.sha256((served / "snapshot.json").read_bytes()).hexdigest()
    assert r.stdout.strip().splitlines()[-1] == want
    assert want != hashlib.sha256((src / "snapshot.json").read_bytes()).hexdigest()


def test_stub_deploy_fails_without_snapshot(tmp_path):
    assert stub(tmp_path).returncode != 0
