"""Argument coverage (FR-024) and the ODD matrix (FR-025); data-model.md `x-odd`."""
from itertools import product

DIMENSIONS = ("city", "road_type", "time_of_day", "weather", "speed_band")


def _key(name):
    return str(name).strip().lower().replace(" ", "_")


def argument(elements):
    """{covered, total, ratio}: leaf claims with a linked evidence element / all leaf claims, whatever their status.
    A leaf is a claim with no claim beneath it (through strategies); an undeveloped one is still counted."""
    by_id = {e["id"]: e for e in elements}

    def kids(e):
        return [by_id[t] for t in e["supportedBy"] if t in by_id]

    def has_claim(e):
        return any(k["type"] == "claim" or (k["type"] == "strategy" and has_claim(k)) for k in kids(e))

    def has_evidence(e):
        return any(k["type"] == "evidence" or (k["type"] == "strategy" and has_evidence(k)) for k in kids(e))

    leaves = [e for e in elements if e["type"] == "claim" and not has_claim(e)]
    covered = sum(has_evidence(e) for e in leaves)
    return {"covered": covered, "total": len(leaves), "ratio": covered / len(leaves) if leaves else None}


def odd_cells(dimensions, evidence_odd):
    """One cell per combination of the listed values, in dimension order. A cell is `covered` when some evidence
    `x-odd` names it: every dimension that x-odd gives matches the cell (names and values case-insensitive); a
    dimension x-odd leaves out matches any value. A dimension with no listed values leaves no cells."""
    named = [{_key(k): str(v).strip().lower() for k, v in o.items()} for o in evidence_odd]
    cells = []
    for combo in product(*(dimensions[d] for d in DIMENSIONS)):
        at = dict(zip(DIMENSIONS, combo, strict=True))
        low = {k: v.lower() for k, v in at.items()}
        covered = any(all(low.get(k) == v for k, v in o.items()) for o in named)
        cells.append({"at": at, "state": "covered" if covered else "gap"})
    return cells


def odd(inputs, case):
    """The snapshot's `odd`: the dimension values and their sources from the inputs, and the cells."""
    dims = {d: list(inputs["odd"].get(d, {}).get("value", [])) if isinstance(inputs["odd"].get(d), dict) else []
            for d in DIMENSIONS}
    src = {d: {f: inputs["odd"][d]["source"][f] for f in ("cite", "locator", "url")} for d in DIMENSIONS if dims[d]}
    ev = [e["x-odd"] for e in case.values() if "x-odd" in e]
    return {"dimensions": dims, "sources": src, "cells": odd_cells(dims, ev)}
