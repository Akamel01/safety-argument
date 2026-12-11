"""S1 T099: the walkthrough check and render (FR-044).

`docs/walkthrough.tmpl.md` needs a `### <id>` section for every developed claim, strategy and defeater id, each with
a `**Rationale:**` line and at least one `**Probe:**` line. Numbers appear only as `{{ snapshot.path }}` references.
"""
import contextlib
import io
import json
from pathlib import Path

import pytest

from safetycase import cli, walkthrough

ROOT = Path(__file__).resolve().parents[2]
SNAP = {
    "elements": [
        {"id": "G-top", "type": "claim", "undeveloped": False},
        {"id": "S-top", "type": "strategy", "undeveloped": False},
        {"id": "G-arch", "type": "claim", "undeveloped": True},  # undeveloped: needs no section
        {"id": "Sn-x", "type": "evidence", "undeveloped": False},  # not a claim or strategy
    ],
    "ledger": [{"id": "D-one"}],
    "claims": {"G-top": {"leaf": {"observed": {"value": 0.77024}}}},
}
GOOD = """# Walkthrough

### G-top
**Rationale:** The observed ratio is {{ claims.G-top.leaf.observed.value:.2f }}.
**Probe:** Why this ratio?

### S-top
**Rationale:** Split by risk kind.
**Probe:** Why four kinds?
**Probe:** Why not five?

### D-one
**Rationale:** A residual doubt.
**Probe:** What if it is wrong?
"""


def problems(tmpl):
    return walkthrough.check(tmpl, SNAP)


def test_ids_are_developed_claims_strategies_and_defeaters():
    assert walkthrough.required_ids(SNAP) == ["G-top", "S-top", "D-one"]


def test_complete_template_has_no_problems():
    assert problems(GOOD) == []


def test_missing_id_is_reported_by_name():
    assert any("D-one" in p and "no section" in p for p in problems(GOOD.split("### D-one")[0]))


def test_missing_rationale_is_reported():
    t = GOOD.replace("**Rationale:** Split by risk kind.\n", "")
    assert any("S-top" in p and "Rationale" in p for p in problems(t))


def test_missing_probe_is_reported():
    t = GOOD.replace("**Probe:** What if it is wrong?\n", "")
    assert any("D-one" in p and "Probe" in p for p in problems(t))


def test_rationale_of_the_next_section_does_not_count():
    t = GOOD.replace("**Rationale:** Split by risk kind.\n", "").replace("### D-one\n", "### D-one\n**Rationale:** x\n")
    assert any("S-top" in p and "Rationale" in p for p in problems(t))


def test_empty_rationale_and_duplicate_heading_are_reported():
    assert any("S-top" in p and "Rationale" in p for p in problems(GOOD.replace("Split by risk kind.", "")))
    assert any("G-top" in p and "more than one" in p for p in problems(GOOD + "\n### G-top\n"))


@pytest.mark.parametrize("bad", ["{{claims.G-top.status}", "{{ claims.G-top status }}", "claims.G-top.status }}"])
def test_malformed_reference_fails_the_check(bad):
    assert any("malformed" in p for p in problems(GOOD.replace("Split by risk kind.", bad)))


def test_minus_one_takes_the_largest_key_of_a_dict():
    snap = {"r": {"0": {"p": 1}, "0.4": {"p": 3}, "0.2": {"p": 2}}}
    assert walkthrough.render("{{ r.-1.p }}", snap) == "3"


def test_non_scalar_and_bad_format_raise_value_error():
    for ref in ("{{ claims.G-top }}", "{{ claims.G-top:.3f }}", "{{ claims.G-top.leaf.observed.value:zz }}"):
        with pytest.raises(ValueError):
            walkthrough.render(ref, SNAP)


def test_hand_typed_figure_fails():
    t = GOOD.replace("Split by risk kind", "Split four ways, 95% sure")
    assert any("hand-typed" in p for p in problems(t))


def test_references_are_not_hand_typed_figures():
    assert not any("hand-typed" in p for p in problems(GOOD))  # GOOD has digits only inside {{ }}


def test_a_section_for_an_id_not_in_the_case_is_reported():
    assert any("G-gone" in p for p in problems(GOOD + "\n### G-gone\n**Rationale:** x\n**Probe:** y\n"))


def test_render_fills_each_reference_from_the_snapshot():
    out = walkthrough.render(GOOD, SNAP)
    assert "The observed ratio is 0.77." in out and "{{" not in out


def test_render_without_a_format_uses_the_value_as_it_is():
    assert walkthrough.render("{{ claims.G-top.leaf.observed.value }}", SNAP) == "0.77024"


def test_unresolved_reference_raises_naming_the_path():
    with pytest.raises(ValueError, match=r"claims\.G-top\.leaf\.nope"):
        walkthrough.render("{{ claims.G-top.leaf.nope }}", SNAP)


def test_build_raises_on_problems_and_returns_the_render_otherwise(tmp_path):
    p = tmp_path / "t.md"
    p.write_text(GOOD)
    assert "0.77" in walkthrough.build(p, SNAP)
    p.write_text(GOOD.split("### D-one")[0])
    with pytest.raises(ValueError, match="D-one"):
        walkthrough.build(p, SNAP)


def assemble(*args):
    err = io.StringIO()
    with contextlib.redirect_stderr(err), pytest.raises(SystemExit) as e:
        cli.main(["assemble", "--results", str(ROOT / "tests/fixtures/toy-results.json"), *args])
    return e.value.code, err.getvalue()


def test_shipped_template_covers_the_shipped_case_and_renders(monkeypatch, tmp_path):  # T101
    monkeypatch.chdir(ROOT)
    code, err = assemble("--out", str(tmp_path / "s.json"), "--walkthrough-out", str(tmp_path / "w.md"))
    assert code == 0, err
    text = (tmp_path / "w.md").read_text()
    snap = json.loads((tmp_path / "s.json").read_text())
    for i in walkthrough.required_ids(snap):
        assert f"### {i}\n" in text
    assert "{{" not in text


def test_assemble_exits_non_zero_on_an_unresolved_reference(monkeypatch, tmp_path):
    monkeypatch.chdir(ROOT)
    t = tmp_path / "t.md"
    t.write_text((ROOT / "docs/walkthrough.tmpl.md").read_text().replace("{{ claims.G-top.status }}",
                                                                          "{{ claims.G-top.nope }}"))
    out = tmp_path / "s.json"
    code, err = assemble("--out", str(out), "--walkthrough", str(t))
    assert code == 1 and "claims.G-top.nope" in err and not out.exists()


def test_every_leaf_section_names_its_run_and_its_sources(monkeypatch, tmp_path):  # CLAUDE.md: every number is cited
    monkeypatch.chdir(ROOT)
    code, err = assemble("--out", str(tmp_path / "s.json"), "--walkthrough-out", str(tmp_path / "w.md"))
    assert code == 0, err
    snap = json.loads((tmp_path / "s.json").read_text())
    run = snap["meta"]["run_id"]
    text = (tmp_path / "w.md").read_text()
    assert f"Run {run}" in text
    leaves = [i for i, c in snap["claims"].items() if "leaf" in c]
    assert leaves
    sections = text.split("\n### ")
    for i in leaves:
        sec = next(x for x in sections if x.startswith(i + "\n"))
        assert "**Source:**" in sec and f"run {run}" in sec, i


def test_assemble_exits_non_zero_when_an_id_is_missing(monkeypatch, tmp_path):  # FR-044
    monkeypatch.chdir(ROOT)
    t = tmp_path / "t.md"
    t.write_text("### G-top\n**Rationale:** r\n**Probe:** p\n")
    out = tmp_path / "s.json"
    code, err = assemble("--out", str(out), "--walkthrough", str(t))
    assert code == 1 and "S-top" in err and not out.exists()
