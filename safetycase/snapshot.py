"""Snapshot assembly (T004, T070, T072). Statuses, causes and miles needed are in; ticket 15 adds the rest."""
import json
from pathlib import Path

from safetycase.case import loader
from safetycase.case import status as claim_status
from safetycase.inputs import loader as inputs_loader
from safetycase.model import miles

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


def _sourced(node):
    return {"value": node["value"], "source": {f: node["source"][f] for f in ("cite", "locator", "url")}}


def add_miles_needed(claims, rate_ratio, inputs, results):
    """FR-017: a rate-ratio claim with a failing spread gets a `leaf` with exactly one of `not_attainable` or
    `miles_needed`. A claim unsupported only by an open defeater has no failing spread, so it gets none."""
    params, run_id = results["params"], results["run_id"]
    for cid, claim in claims.items():
        if cid not in rate_ratio or not any("spread" in c for c in claim.get("causes", [])):
            continue
        city, outcome = rate_ratio[cid]["city"], rate_ratio[cid]["outcome"]
        try:
            c = inputs["cities"][city]
            o = c["outcomes"][outcome]
        except KeyError:
            raise ValueError(f"{cid}: inputs have no cities.{city}.outcomes.{outcome}") from None
        k, m, b = o["fleet_count"]["value"], c["miles_m"]["value"], o["benchmark_kusano"]["value"]
        reason, extra = miles.miles_needed(k, m, b, max(params["spreads"]), params["threshold"])
        claim["leaf"] = {
            "events": _sourced(o["fleet_count"]),
            "miles": _sourced(c["miles_m"]),
            "benchmark": _sourced(o["benchmark_kusano"]),
            "observed": {"value": k / m, "run_id": run_id},
            **({"not_attainable": reason} if reason else {"miles_needed": {"value": extra, "run_id": run_id}}),
        }
        if extra == 0.0:  # the closed form is met but the hierarchical run is not: a bare 0 would mislead
            claim["leaf"]["miles_note"] = miles.MET_AT_ZERO


def assemble(case_path, results_path, inputs_path=None):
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
    claims = claim_status.compute(elements, rate_ratio, defeaters, results)
    if inputs_path:  # miles needed reads the sourced counts, miles and benchmarks (ticket 15 wires the default)
        add_miles_needed(claims, rate_ratio, inputs_loader.load(inputs_path), results)
    return {
        "meta": {"schema_version": SCHEMA_VERSION, "run_id": results["run_id"], "params": results.get("params", {})},
        "elements": elements,
        "claims": claims,
        "branches": {}, "ledger": [], "coverage": {}, "odd": {}, "vru": {}, "standards": {},
    }


def write(case_path, results_path, out_path, inputs_path=None):
    snap = assemble(case_path, results_path, inputs_path)  # raises before any write
    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(snap, indent=2, sort_keys=True) + "\n")
