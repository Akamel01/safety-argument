"""S1 and S2 integration (T127, FR-063, SC-004): scripts/release.sh with gh, wrangler, the run and the build stubbed."""
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def test_release_deploys_records_and_keeps_the_snapshot(rel):
    rel.tag("v0.1.0")
    r = rel.release("v0.1.0")
    assert r.returncode == 0, r.stdout + r.stderr
    deploys = [c for c in rel.wrangler_calls() if c.startswith("wrangler deploy")]
    assert len(deploys) == 1
    # /snapshot.sha256 is deployed beside the snapshot and is the hash of the deployed snapshot.json
    assert (rel.live / "snapshot.sha256").read_text().strip() == sha(rel.live / "snapshot.json")
    run_id = f"run-{rel.sha[:8]}"
    (line,) = rel.log_lines()
    assert line[1:] == ["v0.1.0", run_id, rel.sha, sha(rel.live / "snapshot.json"), "deployed"]
    assert sha(rel.repo / f"snapshots/{run_id}.json") == sha(rel.live / "snapshot.json")
    assert not [c for c in rel.wrangler_calls() if "rollback" in c]


def test_release_never_uses_baseline(rel):
    base = rel.repo / "data/runs"
    base.mkdir(parents=True)
    (base / "BASELINE").write_text("basebasebase\n")
    old = {"run_id": "basebasebase", "commit_sha": "0" * 40, "status": "ok"}
    (base / "basebasebase.json").write_text(json.dumps(old))
    rel.git("add", ".")
    rel.git("commit", "-q", "-m", "baseline")
    sha_ = rel.git("rev-parse", "HEAD")
    rel.tag("v0.1.0")
    r = rel.release("v0.1.0")
    assert r.returncode == 0, r.stdout + r.stderr
    used = json.loads((rel.calls / "build-results.json").read_text())
    assert used["commit_sha"] == sha_  # the tag commit, not the committed baseline
    assert used["run_id"] != "basebasebase"
    assert (rel.calls / "build-release").read_text().strip() == "v0.1.0"
    ran = next(ln for ln in (rel.calls / "calls.log").read_text().splitlines() if ln.startswith("run cwd="))
    assert str(rel.repo) not in ran  # the model ran in the exported tag, not in the working checkout


def test_invalid_snapshot_exits_before_deploy(rel):
    rel.tag("v0.1.0")
    r = rel.release("v0.1.0", BUILD_INVALID="1")
    assert r.returncode != 0
    assert rel.wrangler_calls() == []
    assert rel.log_lines() == []


def cli(*args):
    return subprocess.run(["uv", "run", "--project", str(ROOT), "safetycase", *args], capture_output=True, text=True)


def test_site_rollback_restores_the_previous_snapshot(rel, tmp_path):
    rel.tag("v0.1.0")
    first = f"run-{rel.sha[:8]}"
    assert rel.release("v0.1.0").returncode == 0
    second_sha = rel.commit("second")
    rel.tag("v0.2.0")
    assert rel.release("v0.2.0").returncode == 0
    assert [ln[3] for ln in rel.log_lines()] == [rel.sha, second_sha]
    out = tmp_path / "restored.json"
    r = cli("site", "rollback", "--log", str(rel.repo / "deploy/releases.log"),
            "--snapshots", str(rel.repo / "snapshots"), "--out", str(out))
    assert r.returncode == 0, r.stderr
    assert first in r.stdout
    assert sha(out) == sha(rel.repo / f"snapshots/{first}.json")


def test_site_rollback_without_a_previous_release_fails(rel, tmp_path):
    rel.tag("v0.1.0")
    assert rel.release("v0.1.0").returncode == 0
    r = cli("site", "rollback", "--log", str(rel.repo / "deploy/releases.log"),
            "--snapshots", str(rel.repo / "snapshots"), "--out", str(tmp_path / "x.json"))
    assert r.returncode != 0
