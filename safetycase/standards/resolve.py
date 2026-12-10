"""x-std resolution (FR-045, FR-046): every reference resolves in the catalogue with the same title and level."""


def refs(case, defeaters):
    """(element id, reference) for every well-formed x-std item on the case and the defeaters, in file order.
    Malformed items are left to the schema check, which reports them."""
    items = [(i, e) for i, e in case.items() if isinstance(e, dict)]
    items += [(d.get("id", "defeater"), d) for d in defeaters if isinstance(d, dict)]
    for eid, e in items:
        for r in e.get("x-std") if isinstance(e.get("x-std"), list) else []:
            if isinstance(r, dict) and isinstance(r.get("standard"), str) and isinstance(r.get("clause"), str):
                yield eid, r


def violations(case, defeaters, catalogue):
    """(element id, rule) pairs that name the element and the reference; empty means every reference resolves."""
    out = []
    for eid, r in refs(case, defeaters):
        key = f"{r['standard']}:{r['clause']}"
        c = catalogue.get(key)
        if c is None:
            out.append((eid, f"x-std {key}: not in the standards catalogue"))
            continue
        if r.get("title") != c["title"]:
            out.append((eid, f"x-std {key}: title {r.get('title')!r} differs from the catalogue title {c['title']!r}"))
        if r.get("relation") not in ("addresses", "partial", "gap"):
            out.append((eid, f"x-std {key}: relation {r.get('relation')!r} is not addresses, partial or gap"))
        if r.get("level") != c["level"]:
            out.append((eid, f"x-std {key}: level {r.get('level')!r} must equal the catalogue level {c['level']!r}"))
    return out


def missing(case, defeaters):
    """Ids that FR-045 says must carry an x-std and have none: claims, strategies, SPIs and defeaters."""
    need = [i for i, e in case.items() if isinstance(e, dict) and (i.startswith(("G-", "CG-", "S-")) or "x-spi" in e)]
    need += [d["id"] for d in defeaters if isinstance(d, dict) and "id" in d]
    has = {eid for eid, _ in refs(case, defeaters)}
    return [i for i in need if i not in has]
