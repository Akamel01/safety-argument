#!/usr/bin/env python3
"""Stop and SubagentStop hook. When code changed in this working tree, runs
`scripts/gate.sh fast`; on failure exits 2 so the session keeps working on it.
Docs-only changes, a missing gate (pending ticket 0) and clean trees pass.
The harness caps consecutive Stop blocks, so this cannot loop forever.
Fails open (CI and the orchestrator's own gate run are the real gate).
Self-test: python3 -I stop-gate.py --selftest
"""
import json
import os
import subprocess
import sys

DOC_ONLY = (".md", ".txt", ".png", ".jpg", ".svg")


def code_changed(porcelain):
    for line in porcelain.splitlines():
        path = line[3:].split(" -> ")[-1].strip('"')
        if not (path.startswith("docs/") or path.endswith(DOC_ONLY)):
            return True
    return False


def main():
    data = json.load(sys.stdin)
    cwd = data.get("cwd") or "."
    top = subprocess.run(["git", "-C", cwd, "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
    gate = os.path.join(top, "scripts", "gate.sh") if top else ""
    if not top or not os.path.isfile(gate):
        return
    status = subprocess.run(["git", "-C", top, "status", "--porcelain"], capture_output=True, text=True).stdout
    if not code_changed(status):
        return
    run = subprocess.run(["bash", gate, "fast"], cwd=top, capture_output=True, text=True, timeout=540)
    if run.returncode != 0:
        tail = "\n".join((run.stdout + run.stderr).splitlines()[-40:])
        print(f"`scripts/gate.sh fast` failed (exit {run.returncode}). Fix it before stopping, or say why it cannot pass.\n{tail}", file=sys.stderr)
        sys.exit(2)


def selftest():
    assert not code_changed("")
    assert not code_changed(" M docs/i2p/J001/STATE.md\n?? README.md")
    assert code_changed(" M src/app.ts")
    assert code_changed("R  old.py -> src/new.py")
    assert code_changed("?? scripts/gate.sh")
    print("selftest pass")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit(0)
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:  # fail open: never trap a session on a hook bug
        print(f"i2p stop-gate skipped: {e}", file=sys.stderr)
