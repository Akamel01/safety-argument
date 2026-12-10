"""Argument coverage (FR-024) and the ODD matrix (FR-025); data-model.md `x-odd`."""
from itertools import product

UNSOURCED = "not characterised"  # an `at` value for a dimension whose values the inputs do not list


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
    """One cell per combination of the values listed for the dimensions that have any, in dimension order; a
    dimension with no listed values is set to UNSOURCED in every cell (the schema wants all keys). A cell is
    `covered` only when some evidence `x-odd` names the cell's value for every dimension that is crossed (names and
    values case-insensitive); an x-odd that leaves one out names less than the cell, so the cell is a `gap`."""
    named = [{_key(k): str(v).strip().lower() for k, v in o.items()} for o in evidence_odd]
    crossed = [d for d in dimensions if dimensions[d]]
    cells = []
    for combo in product(*(dimensions[d] for d in crossed)):
        at = {d: UNSOURCED for d in dimensions} | dict(zip(crossed, combo, strict=True))
        covered = any(all(o.get(d) == at[d].lower() for d in crossed) for o in named)
        cells.append({"at": at, "state": "covered" if covered else "gap"})
    return cells


def odd(inputs, case):
    """The snapshot's `odd`: the ISO 34503 dimension list from the inputs with the values listed for each (empty
    when none is sourced), their sources, and the cells."""
    node = inputs["odd"]
    dims = {_key(d): list(node[_key(d)]["value"]) if _key(d) in node else [] for d in node["dimensions"]["value"]}
    src = {d: {f: node[d]["source"][f] for f in ("cite", "locator", "url")} for d in dims if dims[d]}
    src["dimensions"] = {f: node["dimensions"]["source"][f] for f in ("cite", "locator", "url")}
    ev = [e["x-odd"] for e in case.values() if "x-odd" in e]
    return {"dimensions": dims, "sources": src, "cells": odd_cells(dims, ev)}
