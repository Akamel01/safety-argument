"""S1 slow (box only): parameter recovery from synthetic data (T064; SC-001, docs/model-spec.md Parameter recovery)."""
import pytest
from synth_recovery import TRUTH, note, simulate

from safetycase.inputs import loader
from safetycase.model import model, summaries
from safetycase.model import params as P

pytestmark = pytest.mark.slow
MIN_OF_9 = 8


def test_recovers_known_rate_ratios():
    inputs = loader.load("data/inputs.yaml")
    hits = near = 0
    for outcome in loader.OUTCOMES:
        miles, counts, bench = simulate(inputs, outcome)
        idata = model.sample(miles=miles, counts=counts, bench=bench, spread=0, mu_sd=P.DEFAULTS["mu_sd"],
                             tau_scale=P.DEFAULTS["tau_scale"], seed=P.DEFAULTS["seed"])
        by_city, diag = summaries.summarize(idata, loader.CITIES)
        for city, s in by_city.items():
            truth = TRUTH[city]
            lo, hi = s["ci95"]
            hits += lo <= truth <= hi
            near += abs(s["median"] / truth - 1) <= 0.15
            note(f"recovery {outcome}.{city}: truth {truth} median {s['median']:.3f} ci95 [{lo:.3f}, {hi:.3f}] "
                 f"counts {counts} diagnostics {diag}")
    note(f"recovery: ci95 contains truth {hits}/9, median within 15% {near}/9")
    assert hits >= MIN_OF_9 and near >= MIN_OF_9
