"""S1 and S2 integration (T185, FR-057): a live snapshot.json that differs from /snapshot.sha256 is rolled back."""


def test_hash_mismatch_triggers_rollback(rel):
    rel.tag("v0.1.0")
    r = rel.release("v0.1.0", TAMPER="1")
    out = r.stdout + r.stderr
    assert r.returncode != 0
    assert any(c.startswith("wrangler rollback") for c in rel.wrangler_calls())
    run_id = f"run-{rel.sha[:8]}"
    assert run_id in out and rel.sha in out and "rollback" in out
    (line,) = rel.log_lines()  # the job is marked failed, reason rollback, with the run id and the commit SHA
    assert line[1:3] == ["v0.1.0", run_id] and line[3] == rel.sha and line[-2:] == ["failed", "rollback"]


def test_matching_hash_does_not_roll_back(rel):
    rel.tag("v0.1.0")
    assert rel.release("v0.1.0").returncode == 0
    assert not any("rollback" in c for c in rel.wrangler_calls())


def test_first_deploy_with_nothing_to_roll_back_to_is_logged_as_such(rel):  # #96
    rel.tag("v0.1.0")
    r = rel.release("v0.1.0", TAMPER="1", WRANGLER_FAIL="rollback",
                    WRANGLER_ERR="Could not find stable Worker Version to rollback to.")
    assert r.returncode != 0
    assert "no previous version" in r.stderr and "stays live" in r.stderr
    (line,) = rel.log_lines()
    assert line[-2:] == ["failed", "no-previous-version"]


def test_a_rollback_that_fails_for_another_reason_says_roll_back_by_hand(rel):
    rel.tag("v0.1.0")
    r = rel.release("v0.1.0", TAMPER="1", WRANGLER_FAIL="rollback", WRANGLER_ERR="Authentication error")
    assert r.returncode != 0
    assert "Authentication error" in r.stderr and "by hand" in r.stderr
    (line,) = rel.log_lines()
    assert line[-2:] == ["failed", "rollback"]


def test_a_failed_wrangler_deploy_is_logged(rel):
    rel.tag("v0.1.0")
    r = rel.release("v0.1.0", WRANGLER_FAIL="deploy")
    assert r.returncode != 0
    (line,) = rel.log_lines()
    assert line[-2:] == ["failed", "deploy"]
    assert not any("rollback" in c for c in rel.wrangler_calls())
