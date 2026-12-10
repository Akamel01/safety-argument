"""FR-019: fail if a Waymo hub CSV (or any CSV beyond the SGO fixture) or paywalled standard text is committed.

BEST EFFORT, not proof. It flags (1) any .csv outside the allowlist, (2) any file of any extension whose first line
looks like the hub's column header (several hub-style column words in a comma-separated line; the hub's real header
is not documented in research/06, 07, so the word list is a guess), (3) snapshots/*.json holding standard-text keys.
A renamed, reformatted or headerless copy of the hub data would pass.

Usage: python3 -I scripts/check_no_hub_csv.py [root]
Scans the repository, web/out and snapshots/*.json. Skips .git, node_modules, .venv.
"""
import sys
from pathlib import Path

ALLOWED_CSV = {"data/sgo-fixture.csv"}
ALLOWED_DIRS = ("docs/ui/",)  # design tables (routes, microcopy, contrast pairs), not data
SKIP = {".git", "node_modules", ".venv", ".next", ".claude", ".specify"}
PAYWALLED_KEYS = ('"clause_text"', '"standard_text"')
HUB_WORDS = ("waymo", "benchmark", "rider-only", "miles", "injury", "airbag")
MAX_HEADER = 2000  # a minified bundle's first line is longer


def hub_header(p):
    with p.open("rb") as f:
        line = f.readline(MAX_HEADER + 1)
    if len(line) > MAX_HEADER or line.count(b",") < 3:
        return False
    low = line.decode("utf-8", "ignore").lower()
    return sum(w in low for w in HUB_WORDS) >= 2


def main(root):
    root = Path(root)
    bad = []
    for p in root.rglob("*"):
        rel = p.relative_to(root)
        if not p.is_file() or any(part in SKIP for part in rel.parts):
            continue
        posix = rel.as_posix()
        if p.suffix.lower() == ".csv" and posix not in ALLOWED_CSV and not posix.startswith(ALLOWED_DIRS):
            bad.append(f"{rel}: CSV not allowed (no Waymo hub CSV, FR-019)")
        elif hub_header(p) and posix not in ALLOWED_CSV:
            bad.append(f"{rel}: first line looks like a Waymo hub header (FR-019)")
        elif rel.parts[0] == "snapshots" and p.suffix == ".json":
            text = p.read_text()
            bad += [f"{rel}: contains {k} (paywalled standard text)" for k in PAYWALLED_KEYS if k in text]
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]))
