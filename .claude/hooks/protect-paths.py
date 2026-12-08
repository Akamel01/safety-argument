#!/usr/bin/env python3
"""PreToolUse hook (matcher: Edit|Write|MultiEdit|NotebookEdit). Blocks edits to
paths that decide pass or fail (.claude/protected-paths) from any linked git
worktree, where builders work, when main already has that file. Creating a
protected file main lacks is allowed (ticket 0, the UI shell ticket). The
orchestrator in the main checkout may edit them under its own ticket or ADR.
Secret files are blocked everywhere.
Matching is the same as gate G22's `grep -F -f .claude/protected-paths`: a
line matches when it appears anywhere in the repo-relative path. Fails closed.
Self-test: python3 -I protect-paths.py --selftest
"""
import json
import os
import re
import subprocess
import sys

SECRET_FILE = re.compile(r"(^|/)\.env(\.|$)|\.(pem|key|p12)$|(^|/)secrets?/")


def git(cwd, *args):
    return subprocess.run(["git", "-C", cwd, *args], capture_output=True, text=True, timeout=10).stdout.strip()


def existing_dir(path):
    d = os.path.dirname(os.path.abspath(path))
    while not os.path.isdir(d):
        d = os.path.dirname(d)
    return d


def on_main(cwd, rel):
    for ref in ("main", "master"):
        r = subprocess.run(["git", "-C", cwd, "cat-file", "-e", f"{ref}:{rel}"], capture_output=True, timeout=10)
        if r.returncode == 0:
            return True
    return False


def reason_to_block(rel, patterns, linked_worktree, exists_on_main=True):
    if SECRET_FILE.search(rel):
        return "secret files are never edited by agents"
    if linked_worktree and exists_on_main:
        for p in patterns:
            if p in rel:
                return f"'{rel}' is a protected path ({p}); builders never edit what judges them"
    return None


def main():
    data = json.load(sys.stdin)
    ti = data.get("tool_input") or {}
    path = ti.get("file_path") or ti.get("notebook_path")
    if not path:
        return
    d = existing_dir(path)
    top = git(d, "rev-parse", "--show-toplevel")
    if not top:
        return  # not in a repo: nothing to protect
    gd, common = git(d, "rev-parse", "--git-dir", "--git-common-dir").split("\n")
    linked = os.path.realpath(os.path.join(d, gd)) != os.path.realpath(os.path.join(d, common))
    rel = os.path.relpath(os.path.realpath(os.path.abspath(path)), os.path.realpath(top))
    listing = os.path.join(top, ".claude", "protected-paths")
    patterns = []
    if os.path.isfile(listing):
        with open(listing) as f:
            patterns = [ln.strip() for ln in f if ln.strip()]
    reason = reason_to_block(rel, patterns, linked, linked and on_main(d, rel))
    if reason:
        print(f"Blocked by i2p protect-paths: {reason}. Note it in the PR; the orchestrator decides.", file=sys.stderr)
        sys.exit(2)


def selftest():
    pats = ["scripts/gate.sh", ".github/", ".claude/", "tsconfig", "docs/ui/04-system/tokens/"]
    assert reason_to_block("scripts/gate.sh", pats, True)
    assert reason_to_block(".github/workflows/gate.yml", pats, True)
    assert reason_to_block("packages/web/tsconfig.json", pats, True)
    assert reason_to_block("docs/ui/04-system/tokens/color.tokens.json", pats, True)
    assert reason_to_block("src/app.ts", pats, True) is None
    assert reason_to_block("scripts/gate.sh", pats, False) is None  # main checkout: orchestrator
    assert reason_to_block("scripts/gate.sh", pats, True, exists_on_main=False) is None  # ticket 0 creates it
    assert reason_to_block(".env", pats, False)
    assert reason_to_block("config/.env.local", pats, False)
    assert reason_to_block("certs/server.pem", pats, False)
    assert reason_to_block("src/environment.ts", pats, True) is None
    print("selftest pass")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit(0)
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:  # fail closed
        print(f"i2p protect-paths crashed ({e}); blocking to be safe.", file=sys.stderr)
        sys.exit(2)
