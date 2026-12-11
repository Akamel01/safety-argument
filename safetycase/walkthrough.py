"""Walkthrough check and render (T100, FR-044).

`docs/walkthrough.tmpl.md` holds the owner's walkthrough. Every developed claim, strategy and defeater id needs a
`### <id>` section with a `**Rationale:**` line and at least one `**Probe:**` line. Numbers are `{{ path }}` or
`{{ path:fmt }}` references into the snapshot (dotted path, `fmt` a Python format spec); any other digit in the
prose is a hand-typed figure and fails the check. `build` checks, then renders."""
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
        if not any(x.startswith("**Rationale:**") for x in found[i]):
            probs.append(f"{i}: no **Rationale:** line")
        if not any(x.startswith("**Probe:**") for x in found[i]):
            probs.append(f"{i}: no **Probe:** line")
    probs += [f"{i}: section for an id that is not a developed claim, strategy or defeater"
              for i in found if i not in want]
    for n, line in enumerate(tmpl.splitlines(), 1):
        if not HEADING.match(line) and re.search(r"\d", REF.sub("", line)):
            probs.append(f"line {n}: hand-typed figure; use a snapshot reference: {line.strip()}")
    return probs


def _lookup(snap, path):
    """Dotted path into the snapshot; a dict key may hold a dot (a spread such as 0.2); a list is indexed by item id."""
    def walk(node, parts):
        if not parts:
            return node
        if isinstance(node, list):
            return walk(next(x for x in node if x["id"] == parts[0]), parts[1:])
        for k in range(len(parts), 0, -1):
            if (key := ".".join(parts[:k])) in node:
                return walk(node[key], parts[k:])
        raise KeyError(parts[0])

    try:
        return walk(snap, path.split("."))
    except (KeyError, IndexError, ValueError, TypeError, StopIteration):
        raise ValueError(f"walkthrough reference {path} does not resolve in the snapshot") from None


def render(tmpl, snap):
    return REF.sub(lambda m: format(_lookup(snap, m.group(1)), m.group(2) or ""), tmpl)


def build(tmpl_path, snap):
    """Check the template against the snapshot and return the rendered text. Raises ValueError on any problem."""
    tmpl = Path(tmpl_path).read_text()
    if probs := check(tmpl, snap):
        raise ValueError(f"{tmpl_path}: " + "; ".join(probs))
    return render(tmpl, snap)
