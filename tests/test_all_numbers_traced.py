"""S1 T122 (SC-006, FR-012, Constitution VIII): every number in the published snapshot traces.

100% of input values carry a `source`, 100% of model outputs a `run_id`, and the structural counts are computed
from the case, never typed. Runs on the committed baseline and on the toy results."""
from pathlib import Path

import pytest

from safetycase import snapshot
from safetycase.case import branches, coverage, loader

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / f"data/runs/{(ROOT / 'data/runs/BASELINE').read_text().strip()}.json"
TOY = ROOT / "tests/fixtures/toy-results.json"
INPUTS = ROOT / "data/inputs.yaml"
OUTPUT_KEYS = {"median", "p_lt1"}  # keys that mark a model output object (a results cell)


@pytest.fixture(scope="module", params=[BASELINE, TOY], ids=["baseline", "toy"])
def snap(request):
    return snapshot.assemble(ROOT / "case.yaml", request.param, INPUTS)


def walk(node, path=""):
    yield path, node
    if isinstance(node, dict):
        for k, v in node.items():
            yield from walk(v, f"{path}/{k}")
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk(v, f"{path}/{i}")


def test_every_input_value_has_a_source_and_every_output_a_run_id(snap):
    quantities = 0
    for path, n in walk(snap):
        if not isinstance(n, dict):
            continue
        if isinstance(n.get("value"), (int, float)) and not isinstance(n["value"], bool):
            quantities += 1
            src = n.get("source")
            run_id = n.get("run_id")
            sourced = isinstance(src, dict) and src.get("cite") and src.get("locator")
            ok = sourced or (isinstance(run_id, str) and run_id)
            assert ok, f"{path}: number without source or run_id"
        if OUTPUT_KEYS & n.keys():
            quantities += 1
            assert isinstance(n.get("run_id"), str) and n["run_id"], f"{path}: model output without run_id"
    assert quantities > 0


def test_output_run_ids_name_the_published_run(snap):
    ids = {n["run_id"] for _, n in walk(snap) if isinstance(n, dict) and OUTPUT_KEYS & n.keys()}
    assert ids == {snap["meta"]["run_id"]}


def test_structural_counts_are_computed_from_the_case(snap):
    elements, _ = loader.load(ROOT)
    assert {e["id"] for e in snap["elements"]} == set(elements)
    assert snap["coverage"]["argument"] == coverage.argument(snap["elements"])
    assert snap["branches"] == branches.build(snap["elements"], snap["ledger"])
