"""FR-034, SC-004, SC-012: the plain static build (web/out) is what a guest gets, so it must work with no server.

Fails if web/out holds an API URL, `fixture-0001`, any `fx-run-` prototype marker (owner routes included: R1 has no
owner surface), an active state switch, a gallery route, a Set-Cookie, paywalled standard text,
a guest page whose prerendered
<main> is empty (content must not depend on JS), or guest HTML/RSC text that references a chunk carrying `fx-run-`.
The hub-CSV scan stays in the gate's own `hubcsv` step.

Run it on the PLAIN build (`npm --prefix web run build`), never on `build:proto`: the prototype build has the switch and
the gallery on purpose. Usage: python3 -I scripts/check_static_site.py [web/out]
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEXT = {".html", ".js", ".mjs", ".json", ".txt", ".css", ".map", ".svg", ".xml", ".webmanifest", ""}
CHECKS = {
    "API URL": re.compile(
        r"""https?://[^\s"'<>]*\bapi\.[^\s"'<>]+|safety-api\.papyrus-ai\.net|["'`(]/api(?![\w.-])"""
        r"""|NEXT_PUBLIC_API|supabase\.co|localhost:\d+"""
    ),
    "fixture-0001": re.compile(r"fixture-0001"),
    "fx-run- prototype marker": re.compile(r"fx-run-"),
    "state switch": re.compile(r"Prototype states for"),
    "gallery": re.compile(r"Primitives gallery"),
    "Set-Cookie": re.compile(r"set-cookie", re.I),
    "paywalled standard text": re.compile(r"\b(?:clause_text|standard_text)\b"),
}
OWNER_MARK = "fx-run-"
CHUNK = re.compile(r"/_next/static/chunks/[^\"'\s\\]+\.js")
MAIN = re.compile(r"<main\b.*?</main>", re.S)
MIN_MAIN_TEXT = 200


def read(p):
    return p.read_text(errors="ignore")


def main(out):
    out = Path(out).resolve()
    if not out.is_dir():
        print(f"{out}: not a directory (build first)")
        return 1
    bad = []
    files = [p for p in out.rglob("*") if p.is_file() and p.suffix in TEXT]
    for p in files:
        rel = p.relative_to(out).as_posix()
        text = read(p)
        for name, rx in CHECKS.items():
            if rx.search(text):
                bad.append(f"{rel}: {name}")
    for r2 in ("owner", "skeleton"):  # R2 and prototype-only routes: the plain build must not emit them
        if (out / r2).exists():
            bad.append(f"{r2}/: {r2} route in a plain build")
    for g in out.rglob("gallery"):
        bad.append(f"{g.relative_to(out).as_posix()}: gallery route")
    owner_chunks = {f"/{p.relative_to(out).as_posix()}" for p in files if p.suffix == ".js" and OWNER_MARK in read(p)}
    for p in files:
        rel = p.relative_to(out).as_posix()
        if rel.startswith("owner/") or p.suffix not in (".html", ".txt"):
            continue
        bad += [f"{rel}: references owner chunk {c}" for c in sorted(set(CHUNK.findall(read(p))) & owner_chunks)]
        if p.name == "index.html" and not rel.startswith(("_not-found/", "404/")):
            m = MAIN.search(read(p))
            body = re.sub(r"<[^>]+>", " ", re.sub(r"<script.*?</script>", "", m.group(0), flags=re.S)) if m else ""
            if not m or "<h1" not in m.group(0) or len(body.split()) * 5 < MIN_MAIN_TEXT:
                bad.append(f"{rel}: prerendered <main> is empty or has no <h1> (guest content must not depend on JS)")
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ROOT / "web/out"))
