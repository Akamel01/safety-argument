"""`safetycase run`: fit every outcome and spread, retry failed diagnostics once, write results/<run_id>.json."""
import json
import os
import subprocess
import sys
from pathlib import Path

from safetycase.inputs import loader
from safetycase.model import params as P

OK, FAILED = "ok", "failed: diagnostics"
TINY = "test: tiny sampler"  # SAFETYCASE_TINY=1: a fast-test seam; not gated, and `assemble` refuses it
TINY_SAMPLER = {"chains": 2, "tune": 200, "draws": 200}


def _default_fit(inputs, params, sampler):
    from safetycase.model import model, summaries  # pymc is slow to import; keep it out of the pure paths

    cities = loader.CITIES

    def fit(outcome, spread, target_accept):
        cell = [inputs["cities"][c] for c in cities]
        idata = model.sample(
            miles=[c["miles_m"]["value"] for c in cell],
            counts=[c["outcomes"][outcome]["fleet_count"]["value"] for c in cell],
            bench=[c["outcomes"][outcome]["benchmark_kusano"]["value"] for c in cell],
            spread=spread, mu_sd=params["mu_sd"], tau_scale=params["tau_scale"], seed=params["seed"],
            target_accept=target_accept, **sampler)
        return summaries.summarize(idata, cities)

    return fit


def execute(params, results_dir, commit_sha, fit=None, outcomes=loader.OUTCOMES, inputs=None, tiny=False):
    """Returns (results, exit code). `fit(outcome, spread, target_accept)` gives ({city: summary}, diagnostics)."""
    from safetycase.model import model

    sampler = TINY_SAMPLER if tiny else {}
    fit = fit or _default_fit(inputs, params, sampler)
    rid = P.run_id(params, commit_sha)
    res = {"run_id": rid, "ref": params["ref"], "commit_sha": commit_sha, "status": TINY if tiny else OK,
           "params": params, "claims": {}, "diagnostics": {"sampler": {
               "chains": model.CHAINS, "tune": model.TUNE, "draws": model.DRAWS, "cores": 1,
               "target_accept": model.TARGET_ACCEPT, "retry_target_accept": model.RETRY_TARGET_ACCEPT,
               **sampler}, "fits": {}}}
    for outcome in outcomes:
        for spread in params["spreads"]:
            key, target, retried = f"{outcome}@{spread:g}", model.TARGET_ACCEPT, False
            by_city, diag = fit(outcome, spread, target)
            if not diag["passed"] and not tiny:  # one retry, only one (FR-059)
                target, retried = model.RETRY_TARGET_ACCEPT, True
                by_city, diag = fit(outcome, spread, target)
            res["diagnostics"]["fits"][key] = {**diag, "target_accept": target, "retried": retried}
            if not diag["passed"] and not tiny:
                res["status"] = FAILED
                del res["claims"]  # no claim values come out of a failed run
                break
            for city, s in by_city.items():
                res["claims"].setdefault(f"{city}.{outcome}", {})[f"{spread:g}"] = s
        if res["status"] == FAILED:
            break
    out = Path(results_dir)
    out.mkdir(parents=True, exist_ok=True)
    (out / f"{rid}.json").write_text(json.dumps(res, indent=2, sort_keys=True) + "\n")
    return res, 0 if res["status"] in (OK, TINY) else 1


def commit_sha():
    return subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()


def main(args):
    try:
        params = P.load(json.loads(Path(args.params).read_text()))
        inputs = loader.load(args.inputs)
        tiny = os.environ.get("SAFETYCASE_TINY") == "1"
        res, rc = execute(params, args.results_dir, commit_sha(), inputs=inputs, tiny=tiny,
                          outcomes=("any_injury",) if tiny else loader.OUTCOMES)
    except (OSError, ValueError, subprocess.CalledProcessError) as e:
        print(f"run: {e}", file=sys.stderr)
        return 1
    print(f"run_id {res['run_id']} {res['status']}")
    return rc
