"""safetycase command line. `run` and `diff` land in later tickets."""
import argparse
import sys

from safetycase import snapshot
from safetycase.case import loader, rules


def check(args):
    try:
        case, defeaters = loader.load(args.path)
    except (OSError, ValueError) as e:
        print(f"check: {e}", file=sys.stderr)
        return 1
    violations = rules.check(case, defeaters)
    for eid, rule in violations:
        print(f"check: {eid}: {rule}", file=sys.stderr)
    return 1 if violations else 0


def assemble(args):
    try:
        snapshot.write(args.case, args.results, args.out)
    except (OSError, ValueError) as e:
        print(f"assemble: {e}", file=sys.stderr)
        return 1
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(prog="safetycase")
    sub = p.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check")
    c.add_argument("path")
    c.set_defaults(fn=check)
    a = sub.add_parser("assemble")
    a.add_argument("--results", required=True)
    a.add_argument("--case", default="case.yaml")
    a.add_argument("--out", default="web/data/snapshot.json")
    a.set_defaults(fn=assemble)
    for name in ("run", "diff"):
        sub.add_parser(name).set_defaults(fn=lambda _: print("not implemented") or 2)
    args, _ = p.parse_known_args(argv)  # run/diff take flags later; ignore them for now
    sys.exit(args.fn(args))
