"""`safetycase site`: the checks and the rollback behind scripts/release.sh (T129, FR-057, FR-063; R2 reuses them).

validate  a snapshot against schema/snapshot.schema.json (nothing is deployed until it passes)
verify    the live snapshot.json hashes to the published /snapshot.sha256 and to the hash that was deployed;
          polls with backoff until --timeout, past caches, since a fresh deploy takes a while to reach the edge
rollback  restores the snapshot of the release before the current one, from snapshots/<run_id>.json
releases.log line: <utc time> <tag> <run_id> <commit_sha> <sha256> deployed | <sha256> failed <reason>
"""
import hashlib
import http.client
import json
import shutil
import sys
import time
import urllib.request
import uuid
from pathlib import Path

from jsonschema import Draft202012Validator

SCHEMA = Path(__file__).resolve().parents[1] / "schema/snapshot.schema.json"


def validate(args):
    try:
        snap = json.loads(Path(args.snapshot).read_text())
        errors = sorted(Draft202012Validator(json.loads(SCHEMA.read_text())).iter_errors(snap), key=str)
    except (OSError, ValueError) as e:
        print(f"site validate: {e}", file=sys.stderr)
        return 1
    for e in errors[:5]:
        print(f"site validate: {'/'.join(map(str, e.path)) or '(root)'}: {e.message[:200]}", file=sys.stderr)
    return 1 if errors else 0


def _get(url):
    if url.startswith("http"):  # a file: path (tests) takes no query string and has no cache
        url += f"?nocache={uuid.uuid4().hex}"
    # Cloudflare answers 403 to the default Python-urllib User-Agent (#96), so name the client
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "safetycase-site-verify/1"})  # noqa: S310
    with urllib.request.urlopen(req, timeout=30) as r:  # noqa: S310  (https, or file: in tests)
        return r.read()


def verify(args):
    base = args.url.rstrip("/")
    why = "no attempt made"
    deadline, wait = time.monotonic() + args.timeout, max(args.delay, 0.01)
    while True:
        try:
            live = hashlib.sha256(_get(f"{base}/snapshot.json")).hexdigest()
            recorded = _get(f"{base}/snapshot.sha256").decode().split()[0]
        except (OSError, http.client.HTTPException, ValueError, IndexError) as e:
            why = f"cannot read the live site: {e}"
        else:
            if live == recorded and (args.expect is None or live == args.expect):
                print(live)
                return 0
            why = f"live snapshot.json is {live}; /snapshot.sha256 says {recorded}; deployed {args.expect}"
        left = deadline - time.monotonic()
        if left <= 0:
            break
        time.sleep(min(wait, left))
        wait = min(wait * 2, 30)
    print(f"site verify: {why}", file=sys.stderr)
    return 1


def rollback(args):
    deployed = [ln.split() for ln in Path(args.log).read_text().splitlines() if ln.split()[-1:] == ["deployed"]]
    if len(deployed) < 2:
        print("site rollback: no earlier deployed release in the log", file=sys.stderr)
        return 1
    run_id = deployed[-2][2]
    src = Path(args.snapshots) / f"{run_id}.json"
    if not src.exists():
        print(f"site rollback: {src} is missing", file=sys.stderr)
        return 1
    shutil.copyfile(src, args.out)
    print(run_id)
    return 0


def add_parser(sub):
    s = sub.add_parser("site").add_subparsers(dest="site_cmd", required=True)
    v = s.add_parser("validate")
    v.add_argument("snapshot")
    v.set_defaults(fn=validate)
    f = s.add_parser("verify")
    f.add_argument("url")
    f.add_argument("--expect")  # the sha256 that was deployed
    f.add_argument("--delay", type=float, default=5)  # first wait; it doubles, up to 30 s
    f.add_argument("--timeout", type=float, default=300)
    f.set_defaults(fn=verify)
    r = s.add_parser("rollback")
    r.add_argument("--log", default="deploy/releases.log")
    r.add_argument("--snapshots", default="snapshots")
    r.add_argument("--out", required=True)
    r.set_defaults(fn=rollback)
