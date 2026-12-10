"""Standards trace (ADR 0022): catalogue, x-std resolution and the per-standard matrices."""
from safetycase.standards import catalogue, matrix, resolve


def section(case, defeaters, path=catalogue.DEFAULT):
    """The snapshot's `standards` section. Raises ValueError when a reference does not resolve (FR-046)."""
    cat = catalogue.load(path)
    if bare := resolve.missing(case, defeaters):
        raise ValueError(f"{', '.join(bare)}: claims, strategies, defeaters and SPIs need an x-std reference (FR-045)")
    if bad := resolve.violations(case, defeaters, cat):
        raise ValueError("; ".join(f"{eid}: {rule}" for eid, rule in bad))
    refs = matrix.section_refs(case, defeaters, cat)
    public = {k: {f: v for f, v in c.items() if f != "source_note"} for k, c in cat.items()}  # note is in the row
    return {"catalogue": public, "refs": refs, "matrices": matrix.build(cat, refs), "notice": catalogue.NOTICE}
