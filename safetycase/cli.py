"""safetycase command line. `diff` lands in a later ticket."""
import argparse
import json
import sys

from safetycase import site, snapshot
from safetycase.case import loader as case_loader
from safetycase.case import rules
from safetycase.inputs import loader, sgo
from safetycase.standards import catalogue, resolve


def check(args):
    try:
        case, defeaters = case_loader.load(args.path)
    except (OSError, ValueError) as e:
        print(f"check: {e}", file=sys.stderr)
        return 1
    violations = rules.check(case, defeaters)
    try:  # FR-046: every x-std reference resolves in the catalogue
        violations += resolve.violations(case, defeaters, catalogue.load(args.standards or catalogue.DEFAULT))
    except (OSError, ValueError) as e:
        print(f"check: {e}", file=sys.stderr)
        return 1
    for eid, rule in violations:
        print(f"check: {eid}: {rule}", file=sys.stderr)
    return 1 if violations else 0


def assemble(args):
    try:
        snapshot.write(args.case, args.results, args.out, args.inputs, args.release,
                       args.walkthrough, args.walkthrough_out)
    except (OSError, ValueError) as e:
        print(f"assemble: {e}", file=sys.stderr)
        return 1
    return 0


def inputs(args):
    try:
        d = loader.load(args.path)
    except (OSError, ValueError) as e:
        print(f"inputs: {e}", file=sys.stderr)
        return 1
    print(f"inputs: {d['_value_count']} values, all sourced")
    return 0


def sgo_cmd(args):
    try:
        d = loader.load(args.inputs)
        csv_path = args.csv or d["sgo_fixture"]["value"]["path"]
        print(json.dumps(sgo.vru_section(d, csv_path), indent=2, sort_keys=True, default=str))
    except (OSError, ValueError) as e:
        print(f"sgo: {e}", file=sys.stderr)
        return 1
    return 0


def run_cmd(args):
    from safetycase.model import run  # imported here: the other subcommands never load the model stack

    return run.main(args)


def main(argv=None):
    p = argparse.ArgumentParser(prog="safetycase")
    sub = p.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check")
    c.add_argument("path")
    c.add_argument("--standards")  # default: data/standards.yaml
    c.set_defaults(fn=check)
    a = sub.add_parser("assemble")
    a.add_argument("--results", required=True)
    a.add_argument("--case", default="case.yaml")
    a.add_argument("--out", default="web/data/snapshot.json")
    a.add_argument("--inputs", default="data/inputs.yaml")
    a.add_argument("--release")  # the release tag; default: the latest git tag, else "unreleased"
    a.add_argument("--walkthrough")  # template; default docs/walkthrough.tmpl.md beside the case, if present
    a.add_argument("--walkthrough-out")  # render the walkthrough here (the build writes docs/walkthrough.md)
    a.set_defaults(fn=assemble)
    i = sub.add_parser("inputs")
    i.add_argument("path", nargs="?", default="data/inputs.yaml")
    i.set_defaults(fn=inputs)
    g = sub.add_parser("sgo")
    g.add_argument("--inputs", default="data/inputs.yaml")
    g.add_argument("--csv")
    g.set_defaults(fn=sgo_cmd)
    r = sub.add_parser("run")
    r.add_argument("--params", required=True)
    r.add_argument("--inputs", default="data/inputs.yaml")
    r.add_argument("--results-dir", default="results")
    r.set_defaults(fn=run_cmd)
    site.add_parser(sub)
    sub.add_parser("diff").set_defaults(fn=lambda _: print("not implemented") or 2)
    args, _ = p.parse_known_args(argv)  # run/diff take flags later; ignore them for now
    sys.exit(args.fn(args))
