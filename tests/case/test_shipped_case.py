"""S1 T050: the shipped case.yaml and defeaters.yaml (FR-007 to FR-010, FR-027, FR-052). Operator-owned (T054)."""
import itertools
import json
import re
import subprocess
from pathlib import Path

from safetycase.case import loader
from safetycase.snapshot import as_list

ROOT = Path(__file__).resolve().parents[2]
CASE, DEFEATERS = loader.load(ROOT)
BRANCHES = {"G-arch", "G-behav", "G-inservice", "G-monitor"}


def support(i):
    return as_list(CASE[i].get("supportedBy"))


def below(i):  # every element reachable from i by supportedBy
    seen, todo = set(), [i]
    while todo:
        for t in support(todo.pop()):
            if t not in seen:
                seen.add(t)
                todo.append(t)
    return seen


def rate_ratio():
    return {i: e["x-rate-ratio"] for i, e in CASE.items() if "x-rate-ratio" in e}


def test_one_top_claim_one_strategy_four_branches():  # FR-007
    held = {t for i in CASE for t in support(i)}
    assert [i for i in CASE if i.startswith("G-") and i not in held] == ["G-top"]
    assert len(support("G-top")) == 1 and support("G-top")[0].startswith("S-")
    assert set(support(support("G-top")[0])) == BRANCHES


def test_architectural_and_behavioral_are_undeveloped_with_no_evidence():  # FR-008
    for b in ("G-arch", "G-behav"):
        assert CASE[b].get("undeveloped") is True and not support(b)
        assert not [i for i in below(b) if i.startswith("Sn-")]


def test_nine_rate_ratio_claims_no_pooled():  # FR-009
    cells = {(r["city"], r["outcome"]) for r in rate_ratio().values()}
    want = set(itertools.product(["phoenix", "san_francisco", "los_angeles"], ["any_injury", "airbag", "serious"]))
    assert len(rate_ratio()) == 9 and cells == want


def test_rate_ratio_claims_sit_under_the_inservice_branch_with_evidence():
    assert set(rate_ratio()) <= below("G-inservice")
    for i in rate_ratio():
        assert any(t.startswith("Sn-") for t in support(i))


def test_monitoring_branch_is_undeveloped_with_spis_as_context():  # FR-010
    strategy = support("G-monitor")
    assert len(strategy) == 1 and CASE[strategy[0]]["undeveloped"] is True
    spis = {CASE[c]["x-spi"]: (c, CASE[c]) for c in as_list(CASE["G-monitor"]["inContextOf"]) if "x-spi" in CASE[c]}
    assert set(spis) == {"lagging", "leading"}
    for _, e in spis.values():
        assert "threshold" in e["text"].lower()
    assert spis["leading"][1]["x-note"] == "pending: road-digital-twin"
    lag_id, lag = spis["lagging"]
    assert lag_id.startswith("C-") and not support(lag_id)  # a Context element, not an evidenced claim
    evidence = {i for i in below("G-inservice") if i.startswith("Sn-")}
    assert evidence & set(re.findall(r"Sn-[a-z]+-[a-z]+", lag["x-note"]))  # links to collision-branch evidence (FR-010)


def test_named_defeaters():  # FR-027
    got = {d["id"]: (d["type"], d["target"]) for d in DEFEATERS}
    assert got == {
        "D-benchmark-like-for-like": ("undercutting", support("G-inservice")[0]),
        "D-vru-risk-transfer": ("rebutting", "G-inservice"),
        "D-negligent-driving": ("rebutting", "G-behav"),
    }
    assert all(d["reason"].strip() and d["status"] in ("eliminated", "open", "residual") for d in DEFEATERS)


def test_undeveloped_branch_notes_name_stpa_and_iso_21448():  # FR-052
    for b in ("G-arch", "G-behav"):
        assert "STPA" in CASE[b]["x-note"] and "ISO 21448 clauses 6 to 9" in CASE[b]["x-note"]


def test_no_conformance_wording_and_disclaimer_present():
    text = json.dumps([CASE, DEFEATERS]).lower()
    assert "conform" not in text
    assert "illustrative case on public data, not any company's safety case" in CASE["C-scope"]["text"].lower()


def test_check_and_assemble_with_toy_results(tmp_path):
    def cli(*a):
        return subprocess.run(["uv", "run", "--quiet", "safetycase", *a], cwd=ROOT, capture_output=True, text=True)

    assert cli("check", str(ROOT)).returncode == 0
    out = tmp_path / "s.json"
    r = cli("assemble", "--results", "tests/fixtures/toy-results.json", "--out", str(out))
    assert r.returncode == 0, r.stderr
    claims = json.loads(out.read_text())["claims"]
    assert claims["G-top"]["status"] == "unsupported"  # three undeveloped branches (ADR 0009)
    assert claims["G-inservice"]["status"] == "supported"  # toy results clear every cell; no defeater is open there
    assert all(claims[i]["status"] == "supported" for i in rate_ratio())


def test_criterion_text_holds_no_digits():  # FR-062: numbers render from meta.params, never from case text
    assert not re.search(r"\d", CASE["C-criterion"]["text"])
