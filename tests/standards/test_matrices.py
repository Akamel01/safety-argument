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
        want.setdefault((s, clause), {k: [] for k in EMPTY})[ref["relation"]].append(ref["element"])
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


def test_catalogue_entries_carry_no_clause_text_field(std):
    allowed = {"standard", "standard_title", "edition", "clause", "title", "source_url", "level", "edition_note",
               "licence_note"}  # source_note is folded into the matrix row's source and never published here
    assert all(set(c) <= allowed for c in std["catalogue"].values())


def row(std, s, clause):
    return next(r for r in std["matrices"][s]["rows"] if r["clause"] == clause)


def test_literal_rows_of_the_shipped_case(std):  # pinned values, not recomputed from refs
    r = row(std, "ul4600", "16.2")
    assert r["addresses"] == ["C-spi-lagging"] and r["gap"] == ["C-spi-leading"] and r["partial"] == []
    cities = [f"G-{c}-{o}" for c in ("phx", "sf", "la") for o in ("any", "airbag", "serious")]
    assert row(std, "ul4600", "12.1")["addresses"] == ["G-inservice", *cities]
    assert row(std, "iso21448", "9")["gap"] == ["G-arch", "G-behav"]
    assert row(std, "sae-j3016", "all")["partial"] == ["C-scope"]


def test_every_claim_strategy_spi_and_defeater_has_a_reference(std):  # FR-045
    case = yaml.safe_load((ROOT / "case.yaml").read_text())
    defeaters = yaml.safe_load((ROOT / "defeaters.yaml").read_text())
    need = {i for i, e in case.items() if i.startswith(("G-", "S-")) or "x-spi" in e} | {d["id"] for d in defeaters}
    assert need <= {r["element"] for r in std["refs"]}


def test_the_catalogue_lists_only_clauses_the_case_cites(std):  # no uncited table-of-contents rows are published
    assert set(std["catalogue"]) == {r["key"] for r in std["refs"]}


def test_ul4600_rows_cite_the_document_their_titles_came_from(std):
    assert {c["source_url"] for k, c in std["catalogue"].items() if k.startswith("ul4600:")} == {
        "https://users.ece.cmu.edu/~koopman/ul4600/191213_UL4600_VotingVersion.pdf"}


def test_secondary_rows_say_what_the_title_rests_on(std):
    for s in ("sae-j3016", "ieee2846", "iso-pas-8800"):
        cite = std["matrices"][s]["rows"][0]["source"]["cite"]
        assert ";" in cite, cite  # "<standard>, <edition>; <what was actually seen>"


def test_build_on_a_synthetic_catalogue():
    from safetycase.standards import matrix
    cat = {"a:1": {"standard": "a", "standard_title": "A", "edition": "e", "clause": "1", "title": "One",
                   "source_url": "u", "level": "TOC"},
           "a:2": {"standard": "a", "standard_title": "A", "edition": "e", "clause": "2", "title": "Two",
                   "source_url": "https://x", "level": "SECONDARY", "source_note": "seen in a preview"}}
    refs = [{"element": "G-1", "key": "a:1", "relation": "partial", "level": "TOC"},
            {"element": "G-2", "key": "a:1", "relation": "gap", "level": "TOC"}]
    rows = matrix.build(cat, refs)["a"]["rows"]
    assert rows[0] == {"clause": "1", "title": "One", "level": "TOC", "addresses": [], "partial": ["G-1"],
                       "gap": ["G-2"], "source": None}
    assert rows[1]["addresses"] == rows[1]["partial"] == rows[1]["gap"] == []
    assert rows[1]["source"] == {"cite": "A, e; seen in a preview", "locator": "clause 2", "url": "https://x"}
