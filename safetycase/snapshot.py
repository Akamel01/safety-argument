"""Snapshot assembly (T004, T070, T072, T074): case, defeaters, inputs and one run in, one snapshot out (ADR 0011).

the standards section is built by safetycase.standards (T110)."""
import json
import os
import subprocess
from datetime import UTC, datetime
from pathlib import Path

from safetycase import standards, walkthrough
from safetycase.case import branches, coverage, ledger, loader
from safetycase.case import status as claim_status
from safetycase.inputs import loader as inputs_loader
from safetycase.inputs import sgo
from safetycase.model import constants, miles

# gsn2x prefix order matters: CG and CSn before G and C, Sn before S (research/09)
TYPES = (("CG", "counter-goal"), ("CSn", "counter-solution"), ("G", "claim"), ("Sn", "evidence"),
         ("S", "strategy"), ("C", "context"), ("A", "assumption"), ("J", "justification"))
SCHEMA_VERSION = "1"  # schema/snapshot.schema.json (ticket 02)


def element_type(eid):
    for pre, t in TYPES:
        if eid.startswith(pre):
            return t
    raise ValueError(f"{eid}: id has no GSN prefix (G, S, Sn, C, A, J, CG, CSn)")


def as_list(v):  # case.yaml allows a bare id or a list; the schema wants a list
    return [] if v is None else [v] if isinstance(v, str) else list(v)


def _src(source):
    return {f: source[f] for f in ("cite", "locator", "url")}


def _sourced(node):
    return {"value": node["value"], "source": _src(node["source"])}


def add_leaves(claims, rate_ratio, inputs, results):
    """FR-014, FR-017, FR-030: every rate-ratio claim gets a `leaf`: sourced counts, miles and benchmark, the
    observed rate, and per-spread results with their status. A claim with a failing spread also gets exactly one
    of `not_attainable` or `miles_needed`; a claim unsupported only by an open defeater has no failing spread."""
    params, run_id = results["params"], results["run_id"]
    for cid, claim in claims.items():
        if cid not in rate_ratio:
            continue
        city, outcome = rate_ratio[cid]["city"], rate_ratio[cid]["outcome"]
        try:
            c = inputs["cities"][city]
            o = c["outcomes"][outcome]
        except KeyError:
            raise ValueError(f"{cid}: inputs have no cities.{city}.outcomes.{outcome}") from None
        k, m, b = o["fleet_count"]["value"], c["miles_m"]["value"], o["benchmark_kusano"]["value"]
        cells = results.get("claims", {}).get(f"{city}.{outcome}", {})
        spreads = [f"{s:g}" for s in params["spreads"] if f"{s:g}" in cells]  # absent only for an undeveloped claim
        claim["leaf"] = leaf = {
            "events": _sourced(o["fleet_count"]),
            "miles": _sourced(c["miles_m"]),
            "benchmark": _sourced(o["benchmark_kusano"]),
            "observed": {"value": k / m, "run_id": run_id},
        }
        if spreads:
            leaf["results"] = {
                s: {"median": cells[s]["median"], "interval": cells[s]["ci95"], "p_lt1": cells[s]["p_lt1"],
                    "p_gt1": cells[s]["p_gt1"], "mcse": cells[s]["mcse"], "ess_i": cells[s]["ess_i"],
                    "n_lt1": cells[s]["n_lt1"], "status": claim_status.spread_status(cells[s], params["threshold"]),
                    "run_id": run_id}
                for s in spreads}
        if any("spread" in x for x in claim.get("causes", [])):
            reason, extra = miles.miles_needed(k, m, b, max(params["spreads"]), params["threshold"])
            leaf.update({"not_attainable": reason} if reason else {"miles_needed": {"value": extra, "run_id": run_id}})
            if extra == 0.0:  # the closed form is met but the hierarchical run is not: a bare 0 would mislead
                leaf["miles_note"] = miles.MET_AT_ZERO


SAMPLER_KEYS = ("chains", "tune", "draws", "target_accept", "retry_target_accept")
FIT_KEYS = ("rhat_max", "ess_bulk_min", "ess_tail_min", "divergences", "retried")


def diagnostics(results):
    """#79: `meta.diagnostics`. Thresholds come from the constants module the model spec cites; the sampler settings
    and per-fit summary come from the results file (and its seed from the run params). Absent there: absent here."""
    out = {"thresholds": {"rhat_max": constants.RHAT_MAX, "ess_bulk_min": constants.ESS_MIN,
                          "ess_tail_min": constants.ESS_MIN, "divergences_max": constants.DIVERGENCES_MAX}}
    d = results.get("diagnostics") or {}
    if (sampler := d.get("sampler")) and all(k in sampler for k in SAMPLER_KEYS):
        out["sampler"] = {**{k: sampler[k] for k in SAMPLER_KEYS}, **({"seed": results["params"]["seed"]}
                                                                    if "seed" in results.get("params", {}) else {})}
    if (fits := d.get("fits")) and all(k in f for f in fits.values() for k in FIT_KEYS):  # whole or not at all
        out["fits"] = {key: {k: f[k] for k in FIT_KEYS} for key, f in sorted(fits.items())}
    return out


def mark_undeveloped(elements, claims):
    """#80: `claims.<id>.undeveloped: true` for a claim case.yaml flags, or whose every support is undeveloped (a claim
    held only by an undeveloped strategy). Decided here so the viewer never derives it."""
    by_id = {e["id"]: e for e in elements}

    def und(e, seen=()):
        sup = [by_id[i] for i in e["supportedBy"] if i in by_id]
        return e["undeveloped"] or (bool(sup) and e["id"] not in seen and all(und(s, (*seen, e["id"])) for s in sup))

    for cid, c in claims.items():
        if und(by_id[cid]):
            c["undeveloped"] = True


def _hand_made(node):
    return isinstance(node, dict) and isinstance(node.get("value"), dict) and node["value"].get("hand_made") is True


def vru(inputs, release=False):
    """FR-018, FR-062: per-city fleet VRU share from the SGO fixture; the hub's all-locations VRU counts per group,
    each as the hub page shows it, plus their total with a locator that states the sum (the page shows no total).
    Issue #72: a release build leaves hand-made rows out; `cities_state` tells the UI which case it is in."""
    section = sgo.vru_section(inputs, inputs["sgo_fixture"]["value"]["path"])
    cities = {}
    hand = _hand_made(inputs["sgo_fixture"])
    for name, c in ({} if release and hand else section["per_city"]).items():
        src = _src(c["source"])
        cities[name] = {"fleet_vru_share": {"value": c["share"], "source": src},
                        "vru_crashes": {"value": c["vru"], "source": src},
                        "all_crashes": {"value": c["incidents"], "source": src}}
    groups = {g: {"human_benchmark": _sourced(v["benchmark"]), "fleet": _sourced(v["fleet"])}
              for g, v in section["all_locations"].items()}
    hub = {"groups": groups}
    names = [g.capitalize() for g in groups]
    rows = f"{', '.join(names[:-1])} and {names[-1]}"
    for key in ("human_benchmark", "fleet"):  # the hub page shows no total, so the locator says how this one is made
        srcs = [v[key]["source"] for v in groups.values()]
        if any(x != srcs[0] for x in srcs):
            raise ValueError(f"vru_hub.*: the {key} groups cite different sources; cannot total them under one")
        hub[key] = {"value": sum(v[key]["value"] for v in groups.values()),
                    "source": {**srcs[0], "locator": f"sum of the {rows} rows, {srcs[0]['locator']}"}}
    state = "not_available_in_release" if release and hand else "test_fixture" if hand else "real"
    return {"cities": cities, "cities_state": state, "hub": hub}


def sources_of(node):
    """Every distinct {cite, locator, url} under `node`, in first-seen order: the leaf and VRU sources, and also the
    priors, parameters and ODD (FR-031). `secondary` is for paywalled standards not read in full; no input is one."""
    seen = {}

    def walk(n):
        if isinstance(n, dict):
            if {"cite", "locator", "url"} <= set(n):  # a source may carry a `note`; it is not part of the contract
                src = _src(n)
                seen.setdefault(tuple(src.values()), {**src, "secondary": False})
            else:
                for v in n.values():
                    walk(v)
        elif isinstance(n, list):
            for v in n:
                walk(v)

    walk(node)
    return list(seen.values())


def _release():
    try:
        out = subprocess.run(["git", "describe", "--tags", "--abbrev=0"], capture_output=True, text=True, check=True)
        return out.stdout.strip() or "unreleased"
    except (OSError, subprocess.CalledProcessError):
        return "unreleased"  # FR-056: no release tag exists yet


def _built_at():
    """SOURCE_DATE_EPOCH (reproducible-builds.org) if set, so one tag always gives the same bytes; release.sh sets it
    to the tag commit's time. Otherwise the clock."""
    epoch = os.environ.get("SOURCE_DATE_EPOCH")
    when = datetime.fromtimestamp(int(epoch), UTC) if epoch else datetime.now(UTC)
    return when.strftime("%Y-%m-%dT%H:%M:%SZ")


BASELINE_PIN = Path(__file__).resolve().parents[1] / "data/runs/BASELINE"


def assemble(case_path, results_path, inputs_path, release=None):
    """`release` (a tag) switches release mode on (#72, ADR 0015): hand-made inputs are left out, results must carry
    a commit_sha, and the pinned baseline run is refused (it is for development and CI only)."""
    case, defeaters = loader.load(case_path)
    results = json.loads(Path(results_path).read_text())
    if release is not None:
        if not results.get("commit_sha"):
            raise ValueError(f"{results_path}: a release build needs meta.commit_sha; the results have no commit_sha")
        if BASELINE_PIN.exists() and results.get("run_id") == BASELINE_PIN.read_text().strip():
            raise ValueError(f"{results_path}: run {results['run_id']} is the pinned baseline (data/runs/BASELINE), "
                             "for development and CI only; a release build refuses it")
    if (status := results.get("status")) != "ok":  # FR-059: nothing is derived from a failed or unmarked run
        raise ValueError(f"{results_path}: run {results.get('run_id')} has status {status!r}, not 'ok'; refusing")
    if not isinstance(results.get("run_id"), str) or not results["run_id"]:  # FR-012: every output carries a run_id
        raise ValueError(f"{results_path}: results have no run_id")
    elements = [
        {
            "id": i,
            "type": element_type(i),
            "text": e.get("text", ""),
            "undeveloped": bool(e.get("undeveloped", False)),
            "supportedBy": as_list(e.get("supportedBy")),
            "inContextOf": as_list(e.get("inContextOf")),
            **({"x-cae-block": e["x-cae-block"]} if "x-cae-block" in e else {}),
            **({"x-std": e["x-std"]} if "x-std" in e else {}),
        }
        for i, e in case.items()
    ]
    rate_ratio = {i: e["x-rate-ratio"] for i, e in case.items() if "x-rate-ratio" in e}
    claims = claim_status.compute(elements, rate_ratio, defeaters, results)
    mark_undeveloped(elements, claims)
    inputs = inputs_loader.load(inputs_path)  # raises, naming the path, on a value without a source (FR-012)
    add_leaves(claims, rate_ratio, inputs, results)
    section = vru(inputs, release is not None)
    if release is not None:  # nothing hand-made reaches the output, not even as a listed source
        inputs = {k: v for k, v in inputs.items() if not _hand_made(v)}
    led = ledger.build(defeaters, case)
    return {
        "meta": {
            "schema_version": SCHEMA_VERSION, "run_id": results["run_id"], "release": release or _release(),
            **({"commit_sha": results["commit_sha"]} if "commit_sha" in results else {}),
            "built_at": _built_at(),
            "sources": sources_of([inputs, claims, section]),
            "params": results.get("params", {}),
            "diagnostics": diagnostics(results),
        },
        "elements": elements,
        "claims": claims,
        "branches": branches.build(elements, led), "ledger": led, "coverage": {"argument": coverage.argument(elements)},
        "odd": coverage.odd(inputs, case), "vru": section,
        "standards": standards.section(case, defeaters),
    }


def write(case_path, results_path, out_path, inputs_path, release=None, tmpl=None, walkthrough_out=None):
    """FR-044: the walkthrough template is checked against the snapshot before anything is written. Default
    template: docs/walkthrough.tmpl.md beside the case, skipped if absent (fixture cases have none)."""
    snap = assemble(case_path, results_path, inputs_path, release)  # raises before any write
    c = Path(case_path)
    tmpl = Path(tmpl) if tmpl else (c if c.is_dir() else c.parent) / "docs/walkthrough.tmpl.md"
    text = None
    if tmpl.exists():
        text = walkthrough.build(tmpl, snap)
    elif walkthrough_out:
        raise ValueError(f"{tmpl}: walkthrough template not found")
    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_name(out.name + ".tmp")  # replace, so an interrupted write never leaves a truncated snapshot
    tmp.write_text(json.dumps(snap, indent=2, sort_keys=True) + "\n")
    os.replace(tmp, out)
    if walkthrough_out and text is not None:  # after the snapshot, so it never describes one that was not written
        Path(walkthrough_out).write_text(text)
