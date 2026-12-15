"""S1 and S2 integration (T186, FR-058): the gate result is the GitHub check-runs of the tag commit (`gh` stubbed)."""


def test_release_refuses_tag_without_green_gate(rel):
    rel.tag("v0.1.0")
    rel.checks("success", "failure")
    r = rel.release("v0.1.0")
    assert r.returncode != 0
    out = (r.stdout + r.stderr).lower()
    assert "check" in out and "failure" in out
    assert rel.wrangler_calls() == []
    asked = (rel.calls / "calls.log").read_text()
    assert f"commits/{rel.sha}/check-runs" in asked  # the tag commit's check-runs, via `gh api`


def test_release_refuses_a_tag_with_no_check_runs_or_a_pending_one(rel):
    rel.tag("v0.1.0")
    for conclusions in ((), ("success", "skipped")):
        rel.checks(*conclusions)
        assert rel.release("v0.1.0").returncode != 0
    assert rel.wrangler_calls() == []


def test_release_accepts_a_vXYZ_tag_on_main_with_green_checks(rel):
    rel.tag("v1.2.3")
    rel.checks("success", "success")
    r = rel.release("v1.2.3")
    assert r.returncode == 0, r.stdout + r.stderr


def test_release_refuses_a_tag_off_main_or_not_vXYZ(rel):
    rel.tag("release-one")
    assert rel.release("release-one").returncode != 0
    rel.git("checkout", "-q", "-b", "side")
    rel.commit("side")
    rel.tag("v0.9.0")
    r = rel.release("v0.9.0")
    assert r.returncode != 0 and "main" in (r.stdout + r.stderr)
    assert rel.wrangler_calls() == []
