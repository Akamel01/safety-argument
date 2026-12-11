"""FR-034, SC-004, SC-012: the plain static build (web/out) is what a guest gets, so it must work with no server.

Fails if web/out holds an API URL, `fixture-0001`, an active state switch, a gallery route, a Set-Cookie, paywalled
standard text, or if guest HTML references an owner chunk (a chunk that carries owner-screen prototype data, `fx-run-`).
When the target is the repository's own web/out it also runs scripts/check_no_hub_csv.py over the repository,
web/out and snapshots/*.json (no hub CSV, no paywalled text).

Run it on the PLAIN build (`npm --prefix web run build`), never on `build:proto`: the prototype build has the switch and
the gallery on purpose. Usage: python3 -I scripts/check_static_site.py [web/out]
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEXT = {".html", ".js", ".json", ".txt", ".css", ".map", ""}
CHECKS = {  # name: (pattern, what it is)
    "API URL": re.compile(r"""(?:https?://[^\s"'<>]*\bapi\.[^\s"'<>]+|["'`(]/api/|NEXT_PUBLIC_API|supabase\.co|localhost:\d+)"""),
    "fixture-0001": re.compile(r"fixture-0001"),
    "state switch": re.compile(r"Prototype states for"),
    "gallery": re.compile(r"Primitives gallery"),
    "Set-Cookie": re.compile(r"set-cookie", re.I),
    "paywalled standard text": re.compile(r'"(?:clause_text|standard_text)"'),
}
OWNER_MARK = "fx-run-"
SRC = re.compile(r"""(?:src|href)="(/_next/[^"]+\.js)""")


def main(out):
    out = Path(out).resolve()
    if not out.is_dir():
        print(f"{out}: not a directory (build first)")
        return 1
    bad = []
    files = [p for p in out.rglob("*") if p.is_file() and p.suffix in TEXT]
    for p in files:
        rel = p.relative_to(out).as_posix()
        text = p.read_text(errors="ignore")
        for name, rx in CHECKS.items():
            if rx.search(text):
                bad.append(f"{rel}: {name}")
    for g in out.rglob("gallery"):
        bad.append(f"{g.relative_to(out).as_posix()}: gallery route")
    js = [p for p in files if p.suffix == ".js"]
    owner_chunks = {f"/{p.relative_to(out).as_posix()}" for p in js if OWNER_MARK in p.read_text(errors="ignore")}
    for p in files:
        rel = p.relative_to(out).as_posix()
        if p.suffix == ".html" and not rel.startswith("owner/"):
            used = set(SRC.findall(p.read_text(errors="ignore")))
            bad += [f"{rel}: references owner chunk {c}" for c in sorted(used & owner_chunks)]
    if out == ROOT / "web/out":
        hub = str(ROOT / "scripts/check_no_hub_csv.py")
        r = subprocess.run([sys.executable, "-I", hub, str(ROOT)], capture_output=True, text=True)
        if r.returncode:
            bad += (r.stdout + r.stderr).splitlines()
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ROOT / "web/out"))
