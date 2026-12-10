"""De-duplicate an SGO ADS CSV and emit the snapshot `vru` section (FR-018)."""
import csv
from collections import defaultdict
from pathlib import Path

FLEET = "Waymo LLC"
REQUIRED = ("Report ID", "Report Version", "Same Incident ID", "Reporting Entity", "City", "State", "Crash With")


def is_vru(crash_with):
    # Hub VRU groups are pedestrian, cyclist and motorcycle; SGO "Non-Motorist: *" covers the first two (and scooters).
    return crash_with.startswith("Non-Motorist") or crash_with == "Motorcycle"


def read(path):
    lines = [ln for ln in Path(path).read_text().splitlines() if not ln.startswith("#")]
    rows = list(csv.DictReader(lines))
    missing = [c for c in REQUIRED if rows and c not in rows[0]]
    if missing:
        raise ValueError(f"{path}: missing SGO columns {missing}")
    return rows


def dedupe(rows):
    """Fleet reports only; one row per Same Incident ID, the highest Report Version (first in file on a tie)."""
    best = {}
    for r in rows:
        if r["Reporting Entity"] != FLEET:
            continue
        cur = best.get(r["Same Incident ID"])
        if cur is None or int(r["Report Version"]) > int(cur["Report Version"]):
            best[r["Same Incident ID"]] = r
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
