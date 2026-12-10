"""S1 T046: `safetycase check` well-formedness rules, one failing fixture per rule (FR-001 to FR-005, FR-021)."""
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
FIX = ROOT / "tests/fixtures/case"


def check(path):
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "check", str(path)],
                       cwd=ROOT, capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def test_good_fixture_exits_zero():
    rc, out = check(FIX / "structured-x.yaml")
    assert rc == 0, out


def test_shipped_case_directory_exits_zero():
    rc, out = check(ROOT)
    assert rc == 0, out


@pytest.mark.parametrize("name, needles", [
    ("bad-schema.yaml", ["S-split", "x-cae-block", "magic"]),  # FR-001: element id and the schema rule
    ("bad-no-block.yaml", ["S-split", "x-cae-block"]),  # FR-011: every strategy has a CAE block type
    ("bad-xvalue.yaml", ["C-spi", "x-spi"]),  # structured x- values are validated (ADR 0016)
    ("bad-prefix.yaml", ["X-scope", "prefix"]),
    ("bad-link.yaml", ["G-a", "supportedBy", "C-scope"]),  # FR-002: the disallowed link
    ("bad-unsupported.yaml", ["G-a", "unsupported"]),  # FR-003
    ("bad-undeveloped-supported.yaml", ["G-b", "undeveloped"]),
    ("bad-orphan.yaml", ["C-spi", "orphan"]),  # FR-004
    ("bad-cycle.yaml", ["cycle", "G-top", "S-split", "G-a"]),  # FR-005
    ("bad-two-roots.yaml", ["roots", "G-top", "G-second"]),  # FR-005
    ("bad-defeater-target.yaml", ["D-toy", "target", "G-nope"]),  # FR-021
    ("bad-defeater-reason.yaml", ["D-toy", "reason"]),  # FR-021
    ("bad-duplicate-id.yaml", ["duplicate id G-a"]),
    ("bad-duplicate-defeater.yaml", ["duplicate id D-toy"]),
    ("bad-xstd.yaml", ["G-top", "x-std", "sorta"]),  # ADR 0022 shape
    ("bad-xstd-missing.yaml", ["G-top", "level"]),
    ("bad-xodd.yaml", ["Sn-ev", "x-odd", "weather"]),
    ("bad-xrr.yaml", ["G-a", "x-rate-ratio", "outcome"]),
    ("bad-missing-link.yaml", ["S-split", "G-nope", "does not exist"]),
    ("bad-empty.yaml", ["is empty"]),
    ("bad-selfloop.yaml", ["cycle", "G-a -> G-a"]),
    ("bad-unsupported-strategy.yaml", ["S-split", "unsupported"]),
    ("bad-prefix-dash.yaml", ["Gb", "prefix"]),
    ("bad-link-unknown-prefix.yaml", ["X-thing", "prefix"]),
])
def test_bad_fixture_exits_nonzero_and_names_element_and_rule(name, needles):
    rc, out = check(FIX / name)
    assert rc != 0, out
    assert "Traceback" not in out
    assert "Unevaluated" not in out  # one bad x- value must not drag in noise about its neighbours
    for n in needles:
        assert n in out, f"{n!r} missing from: {out}"


def test_link_to_unknown_prefix_is_not_reported_missing():
    _, out = check(FIX / "bad-link-unknown-prefix.yaml")
    assert "does not exist" not in out
