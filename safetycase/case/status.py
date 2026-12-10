"""Claim status, label and causes (ADR 0009 as amended; FR-015, FR-016; docs/model-spec.md).

Pure function of the assembled elements, the defeaters and the results file: no I/O, no model.
Precedence is defeated, then unsupported, then supported.
"""

TOO_CLOSE = "too close to call at this run size"
RANK = {"supported": 0, "unsupported": 1, "defeated": 2}


def spread_status(cell, threshold):
    """One spread's status: supported, defeated, unsupported, or "too close to call" (ADR 0009 as amended).
    "Too close" is an unsupported spread whose P(RR<1) or P(RR>1) is within 2 x MCSE of the threshold."""
    m = 2 * cell["mcse"]
    if cell["p_gt1"] - m >= threshold:
        return "defeated"
    if cell["p_lt1"] - m >= threshold:
        return "supported"
    close = abs(cell["p_lt1"] - threshold) < m or abs(cell["p_gt1"] - threshold) < m
    return "too close to call" if close else "unsupported"


def _rate_ratio(cells, spreads, threshold):
    """(defeated, failing spreads, too close) for one rate-ratio claim; cells are keyed by f"{spread:g}"."""
    by_spread = {s: spread_status(cells[f"{s:g}"], threshold) for s in spreads}
    return ("defeated" in by_spread.values(), [s for s, st in by_spread.items() if st != "supported"],
            "too close to call" in by_spread.values())


def compute(elements, rate_ratio, defeaters, results):
    """The snapshot's `claims`: {claim id: {status, label?, causes?}}.

    elements: assembled element dicts (supportedBy as a list); rate_ratio: {claim id: x-rate-ratio};
    results: the results file, whose claims are keyed "city.outcome" then f"{spread:g}".
    """
    by_id = {e["id"]: e for e in elements}
    params = results.get("params", {})
    spreads, threshold = params.get("spreads", []), params.get("threshold")
    opened = {}
    for d in defeaters:
        if d["status"] == "open":
            opened.setdefault(d["target"], []).append(d["id"])
    out = {}

    def supports(e):  # claims and strategies are the supports that carry status; evidence only counts for defeaters
        return [by_id[t] for t in e["supportedBy"] if t in by_id]

    def caps(e):  # open defeaters on the claim, its strategies and its evidence
        ids = [e["id"]] + [s["id"] for s in supports(e) if s["type"] in ("strategy", "evidence")]
        return sorted(d for i in ids for d in opened.get(i, []))

    def of_strategy(s):  # undeveloped, empty or evidence-only (strategies support claims, GSN v3) supports nothing
        kids = [claim(k) for k in supports(s) if k["type"] == "claim"]
        return "unsupported" if s["undeveloped"] or not kids else max(kids, key=RANK.get)

    def claim(e):
        if e["id"] in out:
            return out[e["id"]]["status"]
        if e["id"] in visiting:
            raise ValueError(f"{e['id']}: supportedBy cycle; run safetycase check")
        visiting.add(e["id"])
        sup = supports(e)
        defeaters_ = caps(e)
        spread_causes, label = [], None
        if e["undeveloped"] or not sup:  # first, for every claim type: no results can rescue an undeveloped claim
            status = "unsupported"
        elif e["id"] in rate_ratio:
            if threshold is None or not spreads:
                raise ValueError(f"{e['id']}: results params need a threshold and spreads (at least one)")
            key = "{city}.{outcome}".format(**rate_ratio[e["id"]])
            cells = results.get("claims", {}).get(key)
            if cells is None or any(f"{s:g}" not in cells for s in spreads):
                raise ValueError(f"{e['id']}: results have no {key} for spreads {spreads}")
            defeated, failing, close = _rate_ratio(cells, spreads, threshold)
            status = "defeated" if defeated else "unsupported" if failing else "supported"
            spread_causes = [{"spread": s} for s in failing]
            label = TOO_CLOSE if status == "unsupported" and close else None
        else:
            kids = [claim(k) if k["type"] == "claim" else of_strategy(k) for k in sup if k["type"] != "evidence"]
            status = max(kids, key=RANK.get) if kids else "supported"  # only evidence: a non-rate leaf
        if status == "supported" and defeaters_:
            status = "unsupported"
        visiting.discard(e["id"])
        out[e["id"]] = {"status": status}
        if status == "unsupported":
            if label:
                out[e["id"]]["label"] = label
            if causes := spread_causes + [{"defeater": d} for d in defeaters_]:
                out[e["id"]]["causes"] = causes
        return status

    visiting = set()
    for e in elements:
        if e["type"] == "claim":
            claim(e)
    return {i: out[i] for i in sorted(out)}
