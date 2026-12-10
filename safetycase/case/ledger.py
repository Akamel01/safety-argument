"""The defeater ledger (FR-021): every defeater with type, target, status and a non-empty reason."""

TYPES = ("rebutting", "undermining", "undercutting")
STATUSES = ("eliminated", "open", "residual")
FIELDS = ("id", "type", "target", "status", "reason", "evidence", "x-std")


def build(defeaters, case):
    """The snapshot's `ledger`, in file order. Raises ValueError on a bad type, status, reason or target."""
    out = []
    for d in defeaters:
        i = d.get("id")
        if d.get("type") not in TYPES:
            raise ValueError(f"{i}: defeater type {d.get('type')!r} is not one of {', '.join(TYPES)}")
        if d.get("status") not in STATUSES:
            raise ValueError(f"{i}: defeater status {d.get('status')!r} is not one of {', '.join(STATUSES)}")
        if not str(d.get("reason") or "").strip():
            raise ValueError(f"{i}: defeater has an empty reason (FR-021)")
        if d.get("target") not in case:
            raise ValueError(f"{i}: defeater target {d.get('target')!r} is not an element of the case (FR-021)")
        out.append({k: d[k] for k in FIELDS if k in d})
    return out
