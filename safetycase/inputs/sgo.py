"""De-duplicate an SGO ADS CSV and emit the snapshot `vru` section (FR-018, research/07)."""
import csv
from collections import defaultdict
from pathlib import Path

FLEET = "Waymo LLC"
REQUIRED = ("Report ID", "Report Version", "Same Incident ID", "Reporting Entity", "City", "State", "Crash With")
MUST_FILL = ("Report ID", "Report Version", "Same Incident ID", "City", "State", "Crash With")
# The hub's VRU groups, exactly. Scooter-Skateboard and Non-Motorist: Other are not hub groups.
VRU = {"Non-Motorist: Pedestrian", "Non-Motorist: Cyclist", "Motorcycle"}


def is_vru(crash_with):
    return crash_with in VRU


def read(path):
    lines = [ln for ln in Path(path).read_text().splitlines() if not ln.startswith("#")]
    reader = csv.DictReader(lines)
    missing = [c for c in REQUIRED if c not in (reader.fieldnames or [])]
    if missing:
        raise ValueError(f"{path}: missing SGO columns {missing}")
    rows = []
    for n, r in enumerate(reader, 1):
        for col in MUST_FILL:
            if not (r.get(col) or "").strip():
                raise ValueError(f"{path}: row {n}, column {col!r}: blank")
        try:
            r["Report Version"] = int(r["Report Version"])
        except ValueError:
            raise ValueError(f"{path}: row {n}, column 'Report Version': not a number") from None
        rows.append(r)
    return rows


def dedupe(rows):
    """Fleet reports only. Pass (a): the highest Report Version per Report ID. Pass (b): one row per Same Incident ID
    and place, the highest version, a tie going to the lowest Report ID. An incident reported in two places counts
    in each."""
    latest = {}
    for r in rows:
        old = latest.get(r["Report ID"])
        if r["Reporting Entity"] == FLEET and (old is None or r["Report Version"] > old["Report Version"]):
            latest[r["Report ID"]] = r
    best = {}
    for r in latest.values():
        key = (r["Same Incident ID"], r["City"], r["State"])
        cur = best.get(key)
        if cur is None or (-r["Report Version"], r["Report ID"]) < (-cur["Report Version"], cur["Report ID"]):
            best[key] = r
    return list(best.values())


def vru_section(inputs, csv_path):
    fix = inputs["sgo_fixture"]
    counts = defaultdict(lambda: [0, 0])
    for r in dedupe(read(csv_path)):
        c = counts[f"{r['City']}, {r['State']}"]
        c[0] += 1
        c[1] += is_vru(r["Crash With"])
    per_city = {
        city: {"incidents": n, "vru": v, "share": round(v / n, 4), "source": fix["source"]}
        for city, (n, v) in sorted(counts.items())
    }
    return {"per_city": per_city, "all_locations": inputs["vru_hub"]}
