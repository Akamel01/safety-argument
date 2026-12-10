"""S1 T107: the standards section of the snapshot (FR-047, FR-048, FR-049, FR-051)."""
import json
import subprocess
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[2]
EDITION_NOTE = "Ed. 3 numbering to be confirmed"
NOTICE = "illustrative trace, not a conformance assessment"
IN_SCOPE = {"ul4600", "iso21448", "iso5083", "iso26262-2", "iso34503", "iso34502", "sae-j3016", "ieee2846",
            "iso-pas-8800", "gsn3", "uksosp"}
EMPTY = {"addresses": [], "partial": [], "gap": []}


@pytest.fixture(scope="module")
def std(tmp_path_factory):
    out = tmp_path_factory.mktemp("snap") / "s.json"
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "assemble", "--results",
                        str(ROOT / "tests/fixtures/toy-results.json"), "--out", str(out)],
                       cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return json.loads(out.read_text())["standards"]


def test_notice_is_the_illustrative_trace_sentence(std):
    assert std["notice"] == NOTICE


def test_one_matrix_per_standard_in_scope(std):
    assert set(std["matrices"]) == IN_SCOPE
    assert {c["standard"] for c in std["catalogue"].values()} == IN_SCOPE


def test_every_row_has_a_level_and_a_catalogue_entry(std):
    for s, m in std["matrices"].items():
        assert m["rows"], s
        for row in m["rows"]:
            assert row["level"] in {"P", "OP", "TOC", "SECONDARY"}
            assert std["catalogue"][f"{s}:{row['clause']}"]["level"] == row["level"]


def test_no_row_is_marked_checked_by_the_operator(std):  # only the operator can set OP; the builder never does
    assert all(c["level"] != "OP" for c in std["catalogue"].values())


def test_secondary_rows_have_a_source_and_others_do_not(std):
    rows = [r for m in std["matrices"].values() for r in m["rows"]]
    assert any(r["level"] == "SECONDARY" for r in rows)
    for r in rows:
        if r["level"] == "SECONDARY":
            assert r["source"] and r["source"]["url"] and r["source"]["cite"] and r["source"]["locator"]
        else:
            assert r["source"] is None


def test_ul4600_rows_carry_the_edition_note_from_the_catalogue(std):
    rows = std["matrices"]["ul4600"]["rows"]
    assert rows
    for r in rows:
        assert std["catalogue"][f"ul4600:{r['clause']}"]["edition_note"] == EDITION_NOTE


def test_matrices_are_computed_from_refs_only(std):
    want = {}
    for ref in std["refs"]:
        s, _, clause = ref["key"].partition(":")
        want.setdefault((s, clause), {"addresses": [], "partial": [], "gap": []})[ref["relation"]].append(ref["element"])
    seen = set()
    for s, m in std["matrices"].items():
        for row in m["rows"]:
            seen.add((s, row["clause"]))
            exp = want.get((s, row["clause"]), EMPTY)
            assert {k: row[k] for k in EMPTY} == exp, (s, row["clause"])
    assert set(want) <= seen  # every cited clause has a row


def test_refs_come_from_elements_and_defeaters_and_match_the_catalogue(std):
    case = yaml.safe_load((ROOT / "case.yaml").read_text())
    defeaters = yaml.safe_load((ROOT / "defeaters.yaml").read_text())
    ids = set(case) | {d["id"] for d in defeaters}
    assert std["refs"]
    for ref in std["refs"]:
        assert ref["element"] in ids
        assert std["catalogue"][ref["key"]]["level"] == ref["level"]
        assert ref["relation"] in {"addresses", "partial", "gap"}


def test_some_clause_nobody_cites_still_has_a_row(std):  # the catalogue lists relevant clauses, not only cited ones
    cited = {r["key"] for r in std["refs"]}
    assert set(std["catalogue"]) - cited


def test_catalogue_entries_carry_no_clause_text_field(std):
    allowed = {"standard", "standard_title", "edition", "clause", "title", "source_url", "level", "edition_note",
               "licence_note"}
    assert all(set(c) <= allowed for c in std["catalogue"].values())
