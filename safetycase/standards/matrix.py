"""The coverage matrix per standard (FR-047, FR-048), computed from the references only."""
from safetycase.standards import resolve


def section_refs(case, defeaters, catalogue):
    return [{"element": eid, "key": f"{r['standard']}:{r['clause']}", "relation": r["relation"], "level": r["level"]}
            for eid, r in resolve.refs(case, defeaters)]


def build(catalogue, refs):
    """One matrix per standard, one row per catalogue clause in catalogue order. A clause nobody cites keeps empty
    lists: it is a gap row. A SECONDARY row carries its source, built from the catalogue entry."""
    cited = {}
    for r in refs:
        cited.setdefault(r["key"], {"addresses": [], "partial": [], "gap": []})[r["relation"]].append(r["element"])
    out = {}
    for key, c in catalogue.items():
        row = {"clause": c["clause"], "title": c["title"], "level": c["level"],
               **cited.get(key, {"addresses": [], "partial": [], "gap": []}), "source": None}
        if c["level"] == "SECONDARY":
            row["source"] = {"cite": f"{c['standard_title']}, {c['edition']}; {c['source_note']}",
                             "locator": f"clause {c['clause']}", "url": c["source_url"]}
        out.setdefault(c["standard"], {"rows": []})["rows"].append(row)
    return out
