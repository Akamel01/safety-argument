"""Standards trace (ADR 0022): catalogue, x-std resolution and the per-standard matrices."""
from safetycase.standards import catalogue, matrix, resolve


def section(case, defeaters, path=catalogue.DEFAULT):
    """The snapshot's `standards` section. Raises ValueError when a reference does not resolve (FR-046)."""
    cat = catalogue.load(path)
    if bad := resolve.violations(case, defeaters, cat):
        raise ValueError("; ".join(f"{eid}: {rule}" for eid, rule in bad))
    refs = matrix.section_refs(case, defeaters, cat)
    return {"catalogue": cat, "refs": refs, "matrices": matrix.build(cat, refs), "notice": catalogue.NOTICE}
