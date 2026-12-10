"""S1 slow (box only): run time budgets (T066; SC-011)."""
import pytest
from synth_recovery import note, run_cli

pytestmark = pytest.mark.slow


@pytest.mark.parametrize("spreads, budget", [([0.0, 0.2, 0.4], 120), ([0.0, 0.1, 0.2, 0.3, 0.4], 300)])
def test_run_finishes_inside_budget(tmp_path, spreads, budget):
    rc, rid, secs, _ = run_cli(tmp_path, {"spreads": spreads})
    note(f"runtime: {len(spreads)} spreads {secs:.1f} s (budget {budget} s) run_id {rid}")
    assert rc == 0 and secs <= budget
