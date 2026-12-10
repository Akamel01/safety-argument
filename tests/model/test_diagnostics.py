"""S1: failed diagnostics retry once, then fail the run and never publish (T187; FR-059). No sampling here."""
import json
import subprocess
from pathlib import Path

from safetycase.model import params as P
from safetycase.model import run, summaries

ROOT = Path(__file__).resolve().parents[2]
SHA = "a" * 40
CELL = {"median": 0.5, "ci95": [0.2, 0.9], "p_lt1": 0.97, "p_gt1": 0.03, "mcse": 0.003, "ess_i": 4000, "n_lt1": 9700}
GOOD = {"rhat_max": 1.001, "ess_bulk_min": 3000.0, "ess_tail_min": 2500.0, "divergences": 0, "passed": True}
BAD = {**GOOD, "rhat_max": 1.05, "passed": False}


def fake(plan):
    """plan(call number) gives the diagnostics; every call's target_accept is recorded."""
    calls = []

    def fit(outcome, spread, target_accept):
        calls.append((outcome, spread, target_accept))
        return {c: dict(CELL) for c in ("phoenix", "san_francisco", "los_angeles")}, plan(len(calls))

    return fit, calls


def go(tmp_path, fit, spreads=(0,)):
    return run.execute(P.load({"spreads": list(spreads)}), tmp_path, SHA, fit=fit, outcomes=("any_injury",))


def test_failure_triggers_exactly_one_retry_at_099_then_passes(tmp_path):
    fit, calls = fake(lambda n: BAD if n == 1 else GOOD)
    res, rc = go(tmp_path, fit)
    assert [c[2] for c in calls] == [0.95, 0.99]
    assert rc == 0 and res["status"] == "ok"
    d = res["diagnostics"]["fits"]["any_injury@0"]
    assert d["retried"] is True and d["target_accept"] == 0.99


def test_pass_first_time_no_retry(tmp_path):
    fit, calls = fake(lambda n: GOOD)
    res, rc = go(tmp_path, fit)
    assert [c[2] for c in calls] == [0.95] and rc == 0
    assert res["diagnostics"]["fits"]["any_injury@0"]["retried"] is False


def test_second_failure_ends_run_failed_diagnostics(tmp_path):
    fit, calls = fake(lambda n: BAD)
    res, rc = go(tmp_path, fit, spreads=(0, 0.2))
    assert len(calls) == 2  # one retry, then stop; the second spread is never fitted
    assert rc != 0 and res["status"] == "failed: diagnostics"
    assert "claims" not in res
    on_disk = json.loads((tmp_path / f"{res['run_id']}.json").read_text())
    assert on_disk["status"] == "failed: diagnostics" and on_disk["run_id"] == res["run_id"]


def test_each_failing_threshold_is_checked():
    ok = {"rhat_max": 1.009, "ess_bulk_min": 401, "ess_tail_min": 401, "divergences": 0}
    assert summaries.passes(ok)
    for k, v in (("rhat_max", 1.01), ("ess_bulk_min", 400), ("ess_tail_min", 400), ("divergences", 1),
                 ("rhat_max", float("nan"))):
        assert not summaries.passes({**ok, k: v}), k


def test_failed_diagnostics_never_publish(tmp_path):
    fit, _ = fake(lambda n: BAD)
    res, _ = go(tmp_path, fit)
    out = tmp_path / "snapshot.json"
    out.write_text('{"last": "published"}\n')
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "assemble", "--results",
                        str(tmp_path / f"{res['run_id']}.json"), "--out", str(out)],
                       cwd=ROOT, capture_output=True, text=True)
    assert r.returncode != 0 and "failed: diagnostics" in r.stderr and "Traceback" not in r.stderr
    assert out.read_text() == '{"last": "published"}\n'
