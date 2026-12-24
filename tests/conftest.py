"""Shared fixture for the release tests (T127, T184 to T186): a throwaway git repo, stubbed `gh`, `wrangler`,
and stubbed run and build steps, so `scripts/release.sh` runs end to end with no network, no token and no model."""
import json
import os
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "tests/fixtures/snapshot.full.json"  # a snapshot that validates against schema/snapshot.schema.json

STUBS = {
    "gh": 'echo "gh $*" >> "$CALLS/calls.log"\ncase "$*" in *check-runs*) cat "$CHECKRUNS" ;; esac\n',
    # deploy publishes ./out to $LIVE (what Workers would serve); TAMPER alters the live snapshot like a bad deploy
    "wrangler": 'echo "wrangler $*" >> "$CALLS/wrangler.log"\n'
                '[ "$1" != "${WRANGLER_FAIL:-}" ] || { echo "${WRANGLER_ERR:-boom}" >&2; exit 1; }\n'
                'if [ "$1" = deploy ]; then rm -rf "$LIVE"; cp -R out "$LIVE"\n'
                '  [ -z "${TAMPER:-}" ] || echo x >> "$LIVE/snapshot.json"; fi\n'
                "exit 0\n",
    # `safetycase run` stand-in: results carry the commit of the tree it runs in
    "run.sh": 'sha=$(git rev-parse HEAD); id="run-${sha:0:8}"; echo "run cwd=$PWD sha=$sha" >> "$CALLS/calls.log"\n'
              'mkdir -p "$2"\n'
              'printf \'{"run_id":"%s","commit_sha":"%s","status":"ok"}\\n\' "$id" "$sha" > "$2/$id.json"\n'
              'echo "run_id $id ok"\n',
    # build stand-in: $1 is the results file the release passed; writes web/out like build-site.sh would
    "build.sh": 'cp "$1" "$CALLS/build-results.json"; echo "$RELEASE" > "$CALLS/build-release"\n'
                'echo "${SOURCE_DATE_EPOCH:-}" > "$CALLS/build-epoch"\n'
                'mkdir -p web/out; echo "<html></html>" > web/out/index.html\n'
                'if [ -n "${BUILD_INVALID:-}" ]; then echo \'{"meta":{}}\' > web/out/snapshot.json\n'
                'else cp "$SNAPSHOT" web/out/snapshot.json; fi\n',
}


class Release:
    def __init__(self, tmp: Path):
        self.tmp = tmp
        self.repo = tmp / "repo"
        self.stubs = tmp / "stubs"
        self.calls = tmp / "calls"
        self.live = tmp / "live"
        self.checkruns = tmp / "checkruns.json"
        for d in (self.repo, self.stubs, self.calls):
            d.mkdir()
        for name, body in STUBS.items():
            p = self.stubs / name
            p.write_text("#!/usr/bin/env bash\n" + body)
            p.chmod(0o755)
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.email", "t@example.com")
        self.git("config", "user.name", "t")
        self.checks("success")

    def git(self, *a):
        r = subprocess.run(["git", "-C", str(self.repo), *a], check=True, capture_output=True, text=True)
        return r.stdout.strip()

    def commit(self, name="c"):
        (self.repo / f"{name}.txt").write_text(name)
        self.git("add", ".")
        self.git("commit", "-q", "-m", name)
        return self.git("rev-parse", "HEAD")

    def tag(self, name):
        self.git("tag", "-a", name, "-m", name)

    def checks(self, *conclusions):
        runs = [{"name": f"job{i}", "status": "completed", "conclusion": c} for i, c in enumerate(conclusions)]
        self.checkruns.write_text(json.dumps({"total_count": len(runs), "check_runs": runs}))

    def release(self, *args, **env):
        e = {
            **os.environ, "PATH": f"{self.stubs}{os.pathsep}{os.environ['PATH']}",
            "SAFETY_REPO": str(self.repo), "WRANGLER": str(self.stubs / "wrangler"),
            "SAFETY_RUN_CMD": 'bash "$STUBS/run.sh" "$1" "$2"', "SAFETY_BUILD_CMD": 'bash "$STUBS/build.sh" "$1"',
            "SAFETY_SITE_URL": self.live.as_uri(), "SAFETY_VERIFY_DELAY": "0", "SAFETY_VERIFY_TIMEOUT": "0",
            "STUBS": str(self.stubs), "CALLS": str(self.calls), "LIVE": str(self.live),
            "CHECKRUNS": str(self.checkruns), "SNAPSHOT": str(SNAPSHOT), **env,
        }
        cmd = [str(ROOT / "scripts/release.sh"), *args]
        return subprocess.run(cmd, env=e, capture_output=True, text=True, cwd=self.tmp)

    def wrangler_calls(self):
        p = self.calls / "wrangler.log"
        return p.read_text().splitlines() if p.exists() else []

    def log_lines(self):
        p = self.repo / "deploy/releases.log"
        return [ln.split() for ln in p.read_text().splitlines()] if p.exists() else []


@pytest.fixture
def rel(tmp_path):
    r = Release(tmp_path)
    r.sha = r.commit("first")
    return r
