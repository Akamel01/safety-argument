"""S1 T093: the defeater ledger (FR-021) through `safetycase assemble`."""
import json
from pathlib import Path

from status_fixtures import SNAPSHOT_V, results, run_assemble

from safetycase import snapshot

ROOT = Path(__file__).resolve().parents[2]
CASE = {"G-top": {"text": "Claim.", "supportedBy": "Sn-ev"}, "Sn-ev": {"text": "Evidence."}}


def D(**kw):
    return {"id": "D-1", "type": "rebutting", "target": "G-top", "status": "open", "reason": "Why.", **kw}


def ledger(tmp_path, defeaters):
    r, out = run_assemble(tmp_path, CASE, results(), defeaters)
    return r, (json.loads(out.read_text())["ledger"] if r.returncode == 0 else None)


def test_every_defeater_emitted_with_type_target_status_reason(tmp_path):
    ds = [D(), D(id="D-2", type="undermining", target="Sn-ev", status="eliminated", reason="Checked.",
                 evidence=["Sn-ev"])]
    r, led = ledger(tmp_path, ds)
    assert r.returncode == 0, r.stderr
    assert [{k: v for k, v in d.items() if k != "x-std"} for d in led] == ds  # x-std is added by the helper


def test_empty_reason_exits_nonzero(tmp_path):
    r, _ = ledger(tmp_path, [D(reason="")])
    assert r.returncode != 0 and "reason" in r.stderr


def test_unknown_target_exits_nonzero(tmp_path):
    r, _ = ledger(tmp_path, [D(target="G-nope")])
    assert r.returncode != 0 and "G-nope" in r.stderr


def test_no_defeaters_is_an_empty_ledger(tmp_path):
    assert ledger(tmp_path, [])[1] == []


def test_shipped_ledger_has_three_defeaters_with_operator_statuses():
    snap = snapshot.assemble(ROOT / "case.yaml", ROOT / "tests/fixtures/toy-results.json", ROOT / "data/inputs.yaml")
    assert list(SNAPSHOT_V.iter_errors(snap)) == []
    got = {d["id"]: (d["type"], d["target"], d["status"]) for d in snap["ledger"]}
    assert got == {"D-benchmark-like-for-like": ("undercutting", "S-inservice", "residual"),
                   "D-vru-risk-transfer": ("rebutting", "G-inservice", "residual"),
                   "D-negligent-driving": ("rebutting", "G-behav", "open")}
    assert all(d["reason"] for d in snap["ledger"])
