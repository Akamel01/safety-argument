"""Walkthrough check and render (T100, FR-044).

`docs/walkthrough.tmpl.md` holds the owner's walkthrough. Every developed claim, strategy and defeater id needs a
`### <id>` section with a `**Rationale:**` line and at least one `**Probe:**` line. Numbers are `{{ path }}` or
`{{ path:fmt }}` references into the snapshot (dotted path, `fmt` a Python format spec); any other digit in the
prose is a hand-typed figure and fails the check (digits only: a number written as a word is not caught). A leftover
`{{` or `}}` is a malformed reference and fails too. A path part `-1` on a dict means its key with the largest
number (the widest spread). `build` checks, then renders."""
import re
from pathlib import Path

REF = re.compile(r"\{\{\s*([^{}:\s]+)\s*(?::([^{}\s]*))?\s*\}\}")
HEADING = re.compile(r"^### (\S+)\s*$")


def required_ids(snap):
    """Developed claims and strategies, then every defeater in the ledger."""
    ids = [e["id"] for e in snap["elements"] if e["type"] in ("claim", "strategy") and not e["undeveloped"]]
    return ids + [d["id"] for d in snap["ledger"]]


def _sections(tmpl):
    out, cur = {}, None
    for line in tmpl.splitlines():
        if m := HEADING.match(line):
            cur = out.setdefault(m.group(1), [])
        elif line.startswith("#"):
            cur = None
        elif cur is not None:
            cur.append(line)
    return out


def check(tmpl, snap):
    """Return the list of problems; empty means the template passes."""
    found, want, probs = _sections(tmpl), required_ids(snap), []
    for i in want:
        if i not in found:
            probs.append(f"{i}: no section (### {i})")
            continue
        for marker in ("Rationale", "Probe"):
            if not any(x.startswith(f"**{marker}:**") and x.split(":**", 1)[1].strip() for x in found[i]):
                probs.append(f"{i}: no **{marker}:** line with text")
    heads = [m.group(1) for line in tmpl.splitlines() if (m := HEADING.match(line))]
    probs += [f"{i}: more than one section" for i in sorted({h for h in heads if heads.count(h) > 1})]
    probs += [f"{i}: section for an id that is not a developed claim, strategy or defeater"
              for i in found if i not in want]
    for n, line in enumerate(tmpl.splitlines(), 1):
        bare = REF.sub("", line)
        if not HEADING.match(line) and re.search(r"\d", bare):
            probs.append(f"line {n}: hand-typed figure; use a snapshot reference: {line.strip()}")
        if "{{" in bare or "}}" in bare:
            probs.append(f"line {n}: malformed {{{{ }}}} reference: {line.strip()}")
    return probs


def _lookup(snap, path):
    """Dotted path into the snapshot; a dict key may hold a dot (a spread such as 0.2); a list is indexed by item id."""
    def walk(node, parts):
        if not parts:
            return node
        if isinstance(node, list):
            return walk(next(x for x in node if x["id"] == parts[0]), parts[1:])
        if parts[0] == "-1":
            return walk(node[max(node, key=float)], parts[1:])
        for k in range(len(parts), 0, -1):
            if (key := ".".join(parts[:k])) in node:
                return walk(node[key], parts[k:])
        raise KeyError(parts[0])

    try:
        return walk(snap, path.split("."))
    except (KeyError, IndexError, ValueError, TypeError, StopIteration):
        raise ValueError(f"walkthrough reference {path} does not resolve in the snapshot") from None


def _fill(m, snap):
    v = _lookup(snap, m.group(1))
    if isinstance(v, (dict, list)):
        raise ValueError(f"walkthrough reference {m.group(1)} is not a single value")
    try:
        return format(v, m.group(2) or "")
    except (TypeError, ValueError):
        raise ValueError(f"walkthrough reference {m.group(1)}: bad format {m.group(2)!r}") from None


def render(tmpl, snap):
    return REF.sub(lambda m: _fill(m, snap), tmpl)


def build(tmpl_path, snap):
    """Check the template against the snapshot and return the rendered text. Raises ValueError on any problem."""
    tmpl = Path(tmpl_path).read_text()
    if probs := check(tmpl, snap):
        raise ValueError(f"{tmpl_path}: " + "; ".join(probs))
    return render(tmpl, snap)
