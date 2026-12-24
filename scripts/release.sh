#!/usr/bin/env bash
# R1 publish, on the box (T129, FR-054, FR-056, FR-057, FR-058, FR-063; plan "Environments, deploy and rollback").
# Usage: scripts/release.sh vX.Y.Z
# Refuses without a release tag, a tag off main, or a tag whose commit has a check-run that is not `success`. Then:
# export the tag, run the model there (so commit_sha is the tag commit, never the committed baseline), build, validate
# the snapshot, deploy it with /snapshot.sha256 beside it, compare the live snapshot.json hash, and on a mismatch
# `wrangler rollback`. Every outcome is a line in deploy/releases.log:
#   <utc time> <tag> <run_id> <commit_sha> <sha256> deployed | <sha256> failed deploy|rollback|no-previous-version
# Needs CLOUDFLARE_API_TOKEN in the environment for the real deploy; the operator gate T130 covers DNS and the first run.
# Overrides, used by the tests: SAFETY_REPO, SAFETY_RUN_CMD, SAFETY_BUILD_CMD (both run in the export, "$1" and "$2"
# as documented below), WRANGLER, SAFETY_SITE_URL, SAFETY_VERIFY_DELAY, SAFETY_VERIFY_TIMEOUT.
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
repo=${SAFETY_REPO:-$here}
site_url=${SAFETY_SITE_URL:-https://safety-argument.papyrus-ai.net}
wrangler=${WRANGLER:-npx --no-install wrangler}
cli=(uv run --project "$here" safetycase)
export HERE=$here
run_cmd=${SAFETY_RUN_CMD:-'uv run --project "$HERE" safetycase run --params "$1" --results-dir "$2"'}  # $1 params file, $2 results dir
build_cmd=${SAFETY_BUILD_CMD:-'npm --prefix web ci --silent && scripts/build-site.sh "$1"'}  # $1 results file; RELEASE=<tag> is set

die() { echo "release: $*" >&2; exit 1; }

tag=${1:-}
git -C "$repo" remote get-url origin >/dev/null 2>&1 && git -C "$repo" fetch -q --tags origin
[ -n "$(git -C "$repo" tag -l)" ] || die "no release tag in the repository"
[ -n "$tag" ] || die "usage: scripts/release.sh vX.Y.Z"
sha=$(git -C "$repo" rev-parse -q --verify "refs/tags/$tag^{commit}") || die "no release tag $tag"
[[ $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "$tag is not a release tag (vX.Y.Z)"
main=refs/heads/main
git -C "$repo" rev-parse -q --verify refs/remotes/origin/main >/dev/null && main=refs/remotes/origin/main
git -C "$repo" merge-base --is-ancestor "$sha" "$main" || die "$tag ($sha) is not on main"

# FR-058: the gate result is the tag commit's GitHub check-runs; all must be `success`
checks=$(cd "$repo" && gh api "repos/{owner}/{repo}/commits/$sha/check-runs?per_page=100") || die "cannot read the check-runs of $sha"
CHECKS=$checks python3 -I - <<'PY' || exit 1
import json, os, sys
runs = json.loads(os.environ["CHECKS"])["check_runs"]
bad = [r["name"] + "=" + (r.get("conclusion") or r["status"]) for r in runs if r.get("conclusion") != "success"]
if not runs or bad:
    sys.exit("release: gate is not green for the tag commit, check-runs: " + (", ".join(bad) or "none found"))
PY

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
src=$tmp/src
git -c advice.detachedHead=false clone -q --branch "$tag" "$repo" "$src"
[ "$(git -C "$src" rev-parse HEAD)" = "$sha" ] || die "export is not the tag commit"
SOURCE_DATE_EPOCH=$(git -C "$src" log -1 --format=%ct)  # meta.built_at: same tag, same snapshot bytes
export SOURCE_DATE_EPOCH

echo '{}' > "$tmp/params.json"  # the defaults; ref "release"
out=$(cd "$src" && bash -c "$run_cmd" _ "$tmp/params.json" "$tmp/results") || die "model run failed"
run_id=$(printf '%s\n' "$out" | sed -n 's/^run_id \([^ ]*\) ok$/\1/p' | tail -1)
[ -n "$run_id" ] || die "model run did not finish ok: $out"
results=$tmp/results/$run_id.json
python3 -I -c 'import json,sys; sys.exit(json.load(open(sys.argv[1])).get("commit_sha") != sys.argv[2])' "$results" "$sha" ||
  die "run $run_id is not from commit $sha"

(cd "$src" && RELEASE=$tag bash -c "$build_cmd" _ "$results") || die "build failed"
snap=$src/web/out/snapshot.json
"${cli[@]}" site validate "$snap" || die "snapshot failed schema validation; nothing deployed"
hash=$(shasum -a 256 "$snap" | cut -d' ' -f1)
echo "$hash" > "$src/web/out/snapshot.sha256"

log=${SAFETY_RELEASES_LOG:-$repo/deploy/releases.log}
note() { mkdir -p "$(dirname "$log")"; echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) $tag $run_id $sha $hash $*" >> "$log"; }

echo "release: deploying $tag run_id=$run_id commit_sha=$sha sha256=$hash"
(cd "$src/web" && $wrangler deploy --assets out) || { note failed deploy; die "wrangler deploy failed"; }
if "${cli[@]}" site verify "$site_url" --expect "$hash" --delay "${SAFETY_VERIFY_DELAY:-5}" \
    --timeout "${SAFETY_VERIFY_TIMEOUT:-300}"; then
  mkdir -p "$repo/snapshots"
  cp "$snap" "$repo/snapshots/$run_id.json"
  note deployed
  echo "release: $tag live, run_id=$run_id"
else
  if ! (cd "$src/web" && $wrangler rollback --message "hash mismatch after $tag $run_id" --yes) > "$tmp/rollback.log" 2>&1; then
    cat "$tmp/rollback.log" >&2
    # wrangler's own words when only one version was ever deployed (versions/rollback/index.ts)
    if grep -q "Could not find stable Worker Version" "$tmp/rollback.log"; then
      note failed no-previous-version
      die "failed: no previous version to roll back to, so the new deploy stays live; check $site_url/snapshot.json against $hash by hand (tag $tag run_id=$run_id commit_sha=$sha)"
    fi
    echo "release: wrangler rollback FAILED, roll back by hand" >&2
  else
    cat "$tmp/rollback.log"
  fi
  note failed rollback
  die "failed: rollback, live snapshot.json did not match the deployed hash (tag $tag run_id=$run_id commit_sha=$sha)"
fi
