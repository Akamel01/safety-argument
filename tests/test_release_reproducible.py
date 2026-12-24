"""#96: two builds of one tag give a byte-identical snapshot: `built_at` is SOURCE_DATE_EPOCH, set by release.sh."""
import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUN = ROOT / f"data/runs/{(ROOT / 'data/runs/BASELINE').read_text().strip()}.json"


def assemble(out, seed):
    env = {**os.environ, "SOURCE_DATE_EPOCH": "1700000000", "PYTHONHASHSEED": seed}
    cmd = ["uv", "run", "--project", str(ROOT), "safetycase", "assemble", "--results", str(RUN), "--out", str(out)]
    subprocess.run(cmd, cwd=ROOT, env=env, check=True)
    return out.read_bytes()


def test_two_assembles_of_the_same_inputs_are_byte_identical(tmp_path):
    first = assemble(tmp_path / "a.json", "1")
    assert first == assemble(tmp_path / "b.json", "2")
    assert json.loads(first)["meta"]["built_at"] == "2023-11-14T22:13:20Z"


def test_release_builds_with_the_tag_commit_time(rel):
    rel.tag("v0.1.0")
    assert rel.release("v0.1.0", SOURCE_DATE_EPOCH="1").returncode == 0
    assert (rel.calls / "build-epoch").read_text().strip() == rel.git("log", "-1", "--format=%ct", rel.sha)
