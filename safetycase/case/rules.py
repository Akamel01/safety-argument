"""Well-formedness rules (T048; FR-001 to FR-005, FR-011, FR-021). A violation is (element id, rule text)."""
import json
from pathlib import Path

from jsonschema import Draft202012Validator

from safetycase.snapshot import TYPES, as_list

SCHEMAS = Path(__file__).resolve().parents[2] / "schema"
CASE_V = Draft202012Validator(json.loads((SCHEMAS / "case.schema.json").read_text()))
DEFEATERS_V = Draft202012Validator(json.loads((SCHEMAS / "defeaters.schema.json").read_text()))

# GSN v3 Table 1:2-2. Counter-goal counts as claim, counter-solution as evidence.
KIND = {"counter-goal": "claim", "counter-solution": "evidence"}
ALLOWED = {
    "supportedBy": {"claim": {"claim", "strategy", "evidence"}, "strategy": {"claim"}},
    "inContextOf": {"claim": {"context", "assumption", "justification"},
                    "strategy": {"context", "assumption", "justification"}},
}
LEAF = {"evidence", "context", "assumption", "justification"}  # must be linked from a claim or strategy


def kind(eid):
    for pre, t in TYPES:
        if eid.startswith(pre + "-"):
            return KIND.get(t, t)
    return None


def _where(error):
    return ".".join(str(p) for p in list(error.absolute_path)[1:])


def _schema(case, defeaters):
    out = []
    errs = sorted(CASE_V.iter_errors(case), key=lambda e: list(map(str, e.absolute_path)))
    bad = {e.absolute_path[0] for e in errs if e.validator != "unevaluatedProperties" and e.absolute_path}
    # one bad x- value makes its siblings "unevaluated"; report the real error, not that noise
    errs = [e for e in errs
            if not (e.validator == "unevaluatedProperties" and e.absolute_path and e.absolute_path[0] in bad)]
    for e in errs:
        eid = str(e.absolute_path[0]) if e.absolute_path else "case"
        where = _where(e)
        out.append((eid, f"schema: {where + ': ' if where else ''}{e.message}"))
    for e in DEFEATERS_V.iter_errors(defeaters):
        path = list(e.absolute_path)
        item = defeaters[path[0]] if path else None
        eid = item.get("id", f"defeaters[{path[0]}]") if isinstance(item, dict) else "defeaters"
        field = ".".join(str(p) for p in path[1:])
        out.append((eid, f"schema: {field + ': ' if field else ''}{e.message}"))
    return out


def _cycle(edges):
    """First supportedBy cycle as a list of ids (first id repeated at the end), else None."""
    state, stack = {}, []

    def visit(n):
        state[n] = 1
        stack.append(n)
        for m in edges.get(n, ()):
            if state.get(m) == 1:
                return stack[stack.index(m):] + [m]
            if m not in state and (c := visit(m)):
                return c
        stack.pop()
        state[n] = 2

    for n in edges:
        if n not in state and (c := visit(n)):
            return c


def check(case, defeaters):
    """All violations of the rules, as (id, rule) pairs; empty means well-formed."""
    out = [(i, "id prefix: must start with G-, S-, Sn-, C-, A-, J-, CG- or CSn-") for i in case if kind(i) is None]
    typed = {i: e for i, e in case.items() if kind(i)}
    out += _schema({i: e for i, e in case.items() if i not in {b for b, _ in out}}, defeaters)
    if any(not isinstance(e, dict) for e in typed.values()):  # schema has said so; the graph rules need maps
        return out
    linked, edges = set(), {}
    for i, e in typed.items():
        k = kind(i)
        for field in ("supportedBy", "inContextOf"):
            for t in as_list(e.get(field)):
                if not isinstance(t, str):
                    continue
                if t not in case:
                    out.append((i, f"link: {field} {t} does not exist"))
                    continue
                if t not in typed:  # exists with a bad prefix; that is reported on t itself
                    continue
                tk = kind(t)
                if tk not in ALLOWED[field].get(k, ()):
                    out.append((i, f"link: {field} {t} ({k} to {tk}) is not allowed by GSN v3 Table 1:2-2"))
                    continue
                linked.add(t)
                if field == "supportedBy":
                    edges.setdefault(i, []).append(t)
        if k in ("claim", "strategy") and not e.get("supportedBy") and not e.get("undeveloped"):
            out.append((i, f"unsupported: {k} has no supportedBy and is not marked undeveloped"))
        if e.get("undeveloped") and e.get("supportedBy"):
            out.append((i, "undeveloped: marked undeveloped but has supportedBy"))
    out += [(i, "orphan: linked from no claim or strategy") for i in typed if kind(i) in LEAF and i not in linked]
    cyc = _cycle(edges)
    if cyc:
        out.append((cyc[0], "cycle: " + " -> ".join(cyc)))
    else:
        supported = {t for ts in edges.values() for t in ts}
        roots = [i for i in typed if i.startswith("G-") and i not in supported]  # counter-goals head their own trees
        if len(roots) != 1:
            out.append((", ".join(roots) or "case", f"roots: expected exactly one root claim, found {len(roots)}"))
    dl = [d for d in defeaters if isinstance(d, dict)] if isinstance(defeaters, list) else []
    ids = [d["id"] for d in dl if isinstance(d.get("id"), str)]
    out += [(i, f"duplicate id {i}") for i in sorted({i for i in ids if ids.count(i) > 1})]
    for d in dl:
        if isinstance(d.get("target"), str) and d["target"] not in case:
            out.append((d.get("id", "defeater"), f"target: {d['target']} is not an element of the case"))
    return out
