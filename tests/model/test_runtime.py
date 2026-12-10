"""S1 slow (box only): run time budgets (T066; SC-011)."""
import json

import pytest
from synth_recovery import note, run_cli

pytestmark = pytest.mark.slow


# The 5-spread run is expected to end "failed: diagnostics" (airbag@0.1 keeps 1 divergence even at target_accept 0.99).
# Operator decision 2026-12-10 (PR 58, decision 2): the zero-divergence rule stays (FR-059), so the budget is checked
# on a run that fails diagnostics, and a pass here is not a sign the run is clean. See research/14, Round 3.
@pytest.mark.parametrize("spreads, budget, status", [([0.0, 0.2, 0.4], 120, "ok"),
                                                     ([0.0, 0.1, 0.2, 0.3, 0.4], 300, "failed: diagnostics")])
def test_run_finishes_inside_budget(tmp_path, spreads, budget, status):
    rc, rid, secs, results = run_cli(tmp_path, {"spreads": spreads})
    note(f"runtime: {len(spreads)} spreads {secs:.1f} s (budget {budget} s) run_id {rid} status {status}")
    assert json.loads(results.read_text())["status"] == status
    assert rc == (0 if status == "ok" else 1) and secs <= budget
