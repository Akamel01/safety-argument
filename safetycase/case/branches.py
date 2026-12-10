"""Baconian m|n per branch (FR-022, FR-026; ADR 0004). Counts, never a probability."""

NONE = "no defeaters identified"


def _below(elements, root):
    """Ids of `root` and everything under it by supportedBy, plus the context, assumptions and justifications
    (inContextOf) of each; a defeater on a branch's context element is a doubt of that branch."""
    by_id = {e["id"]: e for e in elements}
    seen, todo = set(), [root]
    while todo:
        i = todo.pop()
        if i not in seen and i in by_id:
            seen.add(i)
            todo += by_id[i]["supportedBy"] + by_id[i]["inContextOf"]
    return seen


def branch_ids(elements):
    """The claims directly under the root claim's strategies: the case's branches (a strategy is required between
    root and branch). The root is the one claim no element supports."""
    by_id = {e["id"]: e for e in elements}
    supported = {t for e in elements for t in e["supportedBy"]}
    roots = [e for e in elements if e["type"] == "claim" and e["id"] not in supported]
    return [k for r in roots for s in r["supportedBy"] if by_id[s]["type"] == "strategy"
            for k in by_id[s]["supportedBy"] if by_id[k]["type"] == "claim"]


def build(elements, ledger):
    """{branch claim id: {m, n, open, residual, coverage, warning?}}. A defeater belongs to the branch whose subtree
    holds its target or the context of one of its elements; one on the root or its context belongs to none."""
    out = {}
    for b in branch_ids(elements):
        under = _below(elements, b)
        mine = [d for d in ledger if d["target"] in under]
        m = sum(d["status"] == "eliminated" for d in mine)
        out[b] = {"m": m, "n": len(mine),
                  "open": [d["id"] for d in mine if d["status"] == "open"],
                  "residual": [d["id"] for d in mine if d["status"] == "residual"],
                  "coverage": m / len(mine) if mine else "n/a",
                  **({} if mine else {"warning": NONE})}
    return out
