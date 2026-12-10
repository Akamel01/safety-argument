"""S1 slow (box only): same parameters, seed, lockfile and host give byte-identical results (T065; SC-002)."""
import pytest
from synth_recovery import note, run_cli

pytestmark = pytest.mark.slow


def test_two_default_runs_are_byte_identical(tmp_path):
    files = []
    for n in (1, 2):
        rc, rid, secs, f = run_cli(tmp_path / f"r{n}", {})
        assert rc == 0
        files.append((rid, f.read_bytes()))
    note(f"determinism: run_ids {files[0][0]} {files[1][0]}, {len(files[0][1])} bytes, identical {files[0] == files[1]}")
    assert files[0] == files[1]
