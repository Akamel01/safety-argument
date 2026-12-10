"""Run osv-scanner on both lockfiles; exit 1 only on a HIGH or CRITICAL finding (CVSS >= 7.0).

osv-scanner exits non-zero on any finding and has no severity flag, so the filter lives here.
A finding with no severity score counts as HIGH (fail closed).
"""
import json
import subprocess
import sys

LOCKFILES = ["uv.lock", "web/package-lock.json"]


def main():
    cmd = ["osv-scanner", "scan", "--format", "json"]
    for lf in LOCKFILES:
        cmd += ["-L", lf]
    p = subprocess.run(cmd, capture_output=True, text=True, check=False)
    try:
        results = json.loads(p.stdout)["results"]
    except (ValueError, KeyError):
        print(p.stderr, file=sys.stderr)
        return p.returncode or 1  # scanner failed: do not pass
    bad = []
    for r in results:
        for pkg in r["packages"]:
            for g in pkg["groups"]:
                sev = g.get("max_severity", "")
                if not sev or float(sev) >= 7.0:
                    bad.append(f"{pkg['package']['name']} {g['ids']} severity={sev or 'unknown'}")
    print("\n".join(bad) or "osv: no HIGH or CRITICAL findings")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
