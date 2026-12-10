"""Helpers for the slow model tests (box only): the synthetic-data generator for recovery and the CLI runner."""
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

from safetycase.inputs import loader

ROOT = Path(__file__).resolve().parents[2]
TRUTH = {"phoenix": 0.2, "san_francisco": 0.5, "los_angeles": 0.9}  # docs/model-spec.md Parameter recovery
EXPOSURE = 100  # times the real miles (operator, 2026-12-08)
SIM_SEED = 20261209  # fixed simulation seed, separate from the sampler seed


def simulate(inputs, outcome, exposure=EXPOSURE):
    """(miles, counts, bench) over the cities: counts ~ Poisson(exposure * miles * bench * RR_truth)."""
    rng = np.random.default_rng([SIM_SEED, loader.OUTCOMES.index(outcome)])
    cell = [inputs["cities"][c] for c in loader.CITIES]
    miles = [exposure * c["miles_m"]["value"] for c in cell]
    bench = [c["outcomes"][outcome]["benchmark_kusano"]["value"] for c in cell]
    counts = [int(rng.poisson(m * b * TRUTH[c])) for m, b, c in zip(miles, bench, loader.CITIES, strict=True)]
    return miles, counts, bench


def note(msg):
    """Print and append to results/slow.log (gitignored) so the box run leaves its numbers behind."""
    print(msg)
    (ROOT / "results").mkdir(exist_ok=True)
    with (ROOT / "results" / "slow.log").open("a") as f:
        f.write(msg + "\n")


def run_cli(out_dir, params):
    """`safetycase run` with these params into out_dir: (exit code, run_id, seconds, results file)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    pf = out_dir / "params.json"
    pf.write_text(json.dumps(params))
    t0 = time.perf_counter()
    r = subprocess.run([str(Path(sys.executable).parent / "safetycase"), "run", "--params", str(pf), "--results-dir",
                        str(out_dir / "results")], cwd=ROOT, capture_output=True, text=True)
    secs = time.perf_counter() - t0
    rid = r.stdout.split()[1] if r.stdout.startswith("run_id") else None
    return r.returncode, rid, secs, out_dir / "results" / f"{rid}.json"
