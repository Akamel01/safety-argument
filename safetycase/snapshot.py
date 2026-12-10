"""Snapshot assembly (T004, T070). Claim statuses and causes are in; tickets 14-15 add miles needed and the rest."""
import json
from pathlib import Path

from safetycase.case import loader
from safetycase.case import status as claim_status

# gsn2x prefix order matters: CG and CSn before G and C, Sn before S (research/09)
TYPES = (("CG", "counter-goal"), ("CSn", "counter-solution"), ("G", "claim"), ("Sn", "evidence"),
         ("S", "strategy"), ("C", "context"), ("A", "assumption"), ("J", "justification"))
SCHEMA_VERSION = "1"  # schema/snapshot.schema.json (ticket 02)


def element_type(eid):
    for pre, t in TYPES:
        if eid.startswith(pre):
            return t
    raise ValueError(f"{eid}: id has no GSN prefix (G, S, Sn, C, A, J, CG, CSn)")


def as_list(v):  # case.yaml allows a bare id or a list; the schema wants a list
    return [] if v is None else [v] if isinstance(v, str) else list(v)


def assemble(case_path, results_path):
    case, defeaters = loader.load(case_path)
    results = json.loads(Path(results_path).read_text())
    if (status := results.get("status", "ok")) != "ok":  # FR-059: nothing is derived from a failed run
        raise ValueError(f"{results_path}: run {results.get('run_id')} is '{status}'; refusing to assemble")
    elements = [
        {
            "id": i,
            "type": element_type(i),
            "text": e.get("text", ""),
            "undeveloped": bool(e.get("undeveloped", False)),
            "supportedBy": as_list(e.get("supportedBy")),
            "inContextOf": as_list(e.get("inContextOf")),
            **({"x-cae-block": e["x-cae-block"]} if "x-cae-block" in e else {}),
        }
        for i, e in case.items()
    ]
    rate_ratio = {i: e["x-rate-ratio"] for i, e in case.items() if "x-rate-ratio" in e}
    return {
        "meta": {"schema_version": SCHEMA_VERSION, "run_id": results["run_id"], "params": results.get("params", {})},
        "elements": elements,
        "claims": claim_status.compute(elements, rate_ratio, defeaters, results),
        "branches": {}, "ledger": [], "coverage": {}, "odd": {}, "vru": {}, "standards": {},
    }


def write(case_path, results_path, out_path):
    snap = assemble(case_path, results_path)  # raises before any write
    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(snap, indent=2, sort_keys=True) + "\n")
