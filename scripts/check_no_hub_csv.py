"""FR-019: fail if a Waymo hub CSV (or any CSV beyond the SGO fixture) or paywalled standard text is committed.

Usage: python3 -I scripts/check_no_hub_csv.py [root]
Scans the repository, web/out and snapshots/*.json. Skips .git, node_modules, .venv.
"""
import sys
from pathlib import Path

ALLOWED_CSV = {"data/sgo-fixture.csv"}
ALLOWED_DIRS = ("docs/ui/",)  # design tables (routes, microcopy, contrast pairs), not data
SKIP = {".git", "node_modules", ".venv", ".next", ".claude", ".specify"}
PAYWALLED_KEYS = ('"clause_text"', '"standard_text"')


def main(root):
    root = Path(root)
    bad = []
    for p in root.rglob("*"):
        rel = p.relative_to(root)
        if not p.is_file() or any(part in SKIP for part in rel.parts):
            continue
        if p.suffix.lower() == ".csv" and rel.as_posix() not in ALLOWED_CSV \
                and not rel.as_posix().startswith(ALLOWED_DIRS):
            bad.append(f"{rel}: CSV not allowed (no Waymo hub CSV, FR-019)")
        elif rel.parts[0] == "snapshots" and p.suffix == ".json":
            text = p.read_text()
            bad += [f"{rel}: contains {k} (paywalled standard text)" for k in PAYWALLED_KEYS if k in text]
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]))
