#!/usr/bin/env python3
"""Fail unless every AC-n id in the pre-migration spec appears exactly once as
"(was AC-n)" in specs/001-av-safety-case/spec.md. Stdlib only.

The old spec is read from git history: HEAD while it is still the original,
else the newest commit that touched it and still held AC ids (override with
--old-ref)."""
import argparse, re, subprocess, sys
from collections import Counter

OLD = "docs/i2p/j001-av-safety-case/spec.md"
NEW = "specs/001-av-safety-case/spec.md"

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--old-ref", default=None)
    ap.add_argument("--new", default=NEW)
    a = ap.parse_args()
    def show(ref):
        return subprocess.run(["git", "show", f"{ref}:{OLD}"], capture_output=True, text=True, check=True).stdout
    refs = [a.old_ref] if a.old_ref else ["HEAD"] + subprocess.run(
        ["git", "log", "--format=%H", "--", OLD], capture_output=True, text=True, check=True).stdout.split()
    old = ""
    for r in refs:
        old = show(r)
        if re.search(r"\bAC-\d+\b", old):
            break
    ids = set(re.findall(r"\bAC-\d+\b", old))
    new = open(a.new, encoding="utf-8").read()
    seen = Counter(re.findall(r"\(was (AC-\d+)\)", new))
    missing = sorted(i for i in ids if seen[i] == 0)
    dup = sorted(i for i in ids if seen[i] > 1)
    extra = sorted(i for i in seen if i not in ids)
    key = lambda s: int(s.split("-")[1])
    for label, xs in (("missing", missing), ("duplicated", dup), ("unknown", extra)):
        if xs:
            print(f"FAIL {label}: " + ", ".join(sorted(xs, key=key)))
    if missing or dup or extra:
        return 1
    print(f"OK: {len(ids)} AC ids, each exactly once as (was AC-n)")
    return 0

if __name__ == "__main__":
    sys.exit(main())
