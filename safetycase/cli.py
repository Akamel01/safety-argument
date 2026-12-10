"""safetycase command line. `run` and `diff` land in later tickets."""
import argparse
import sys

from safetycase import snapshot

PREFIXES = ("CG", "CSn", "G", "Sn", "S", "C", "A", "J")  # gsn2x id prefixes (research/09)


def check(args):
    # ponytail: skeleton check only (parses, ids have a GSN prefix); ticket 08 adds the real rules
    try:
        case = snapshot.load_case(args.path)
    except (OSError, ValueError) as e:
        print(f"check: {e}", file=sys.stderr)
        return 1
    bad = [i for i in case if not i.startswith(PREFIXES)]
    for i in bad:
        print(f"check: {i}: id has no GSN prefix", file=sys.stderr)
    return 1 if bad or not case else 0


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
