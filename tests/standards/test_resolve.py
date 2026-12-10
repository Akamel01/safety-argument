"""S1 T106: `safetycase check` resolves every x-std reference against data/standards.yaml (FR-045, FR-046)."""
import subprocess
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]

CAT = {"ul4600:16.2": {"standard_title": "UL 4600", "edition": "Ed. 3", "clause": "16.2", "title": "Metric definition",
                       "source_url": "https://example.invalid/ul", "level": "TOC",
                       "edition_note": "Ed. 3 numbering to be confirmed"}}
CASE = {
    "G-top": {"text": "Top.", "supportedBy": "Sn-e"},
    "Sn-e": {"text": "Evidence."},
}
REF = {"standard": "ul4600", "clause": "16.2", "title": "Metric definition", "relation": "partial", "level": "TOC"}


def check(tmp_path, ref, catalogue=CAT, defeaters=None):
    case = {**CASE, "G-top": {**CASE["G-top"], "x-std": [ref]}}
    (tmp_path / "case.yaml").write_text(yaml.safe_dump(case))
    if defeaters:
        (tmp_path / "defeaters.yaml").write_text(yaml.safe_dump(defeaters))
    (tmp_path / "standards.yaml").write_text(yaml.safe_dump(catalogue))
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "check", str(tmp_path / "case.yaml"),
                        "--standards", str(tmp_path / "standards.yaml")], cwd=ROOT, capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def test_resolving_reference_exits_zero(tmp_path):
    rc, out = check(tmp_path, REF)
    assert rc == 0, out


def test_unknown_clause_is_named(tmp_path):
    rc, out = check(tmp_path, {**REF, "clause": "99.9"})
    assert rc != 0
    assert "G-top" in out and "ul4600:99.9" in out and "Traceback" not in out


def test_unknown_standard_is_named(tmp_path):
    rc, out = check(tmp_path, {**REF, "standard": "nope"})
    assert rc != 0
    assert "G-top" in out and "nope:16.2" in out


def test_title_that_differs_from_the_catalogue_is_named(tmp_path):
    rc, out = check(tmp_path, {**REF, "title": "Metrics"})
    assert rc != 0
    assert "G-top" in out and "ul4600:16.2" in out and "title" in out


def test_reference_without_level_is_named(tmp_path):
    ref = {k: v for k, v in REF.items() if k != "level"}
    rc, out = check(tmp_path, ref)
    assert rc != 0
    assert "G-top" in out and "ul4600:16.2" in out and "level" in out


def test_reference_level_other_than_the_catalogue_level_is_named(tmp_path):
    rc, out = check(tmp_path, {**REF, "level": "OP"})  # a reference cannot claim a stronger check than the catalogue
    assert rc != 0
    assert "G-top" in out and "ul4600:16.2" in out and "level" in out


def test_catalogue_entry_without_level_is_named(tmp_path):
    cat = {"ul4600:16.2": {k: v for k, v in CAT["ul4600:16.2"].items() if k != "level"}}
    rc, out = check(tmp_path, REF, cat)
    assert rc != 0
    assert "ul4600:16.2" in out and "level" in out and "Traceback" not in out


def test_defeater_reference_is_resolved_too(tmp_path):
    d = [{"id": "D-x", "type": "rebutting", "target": "G-top", "status": "open", "reason": "Because.",
          "x-std": [{**REF, "clause": "1.1"}]}]
    rc, out = check(tmp_path, REF, defeaters=d)
    assert rc != 0
    assert "D-x" in out and "ul4600:1.1" in out


def test_shipped_case_resolves_against_the_shipped_catalogue():
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "check", str(ROOT)], cwd=ROOT, capture_output=True,
                       text=True)
    assert r.returncode == 0, r.stderr
