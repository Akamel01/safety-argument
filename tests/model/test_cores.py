"""S1 slow (box only): cores=1 and cores=4 give the same draws (T193; SC-002, docs/model-spec.md Reproducibility)."""
import pytest
from synth_recovery import note

from safetycase.inputs import loader
from safetycase.model import model, run
from safetycase.model import params as P

pytestmark = pytest.mark.slow
SHA = "b" * 40


def test_cores_1_and_4_give_the_same_draws(tmp_path, monkeypatch):
    inputs = loader.load("data/inputs.yaml")
    params = P.load({"spreads": [0.2]})
    out = {}
    real = model.pm.sample
    for cores in (1, 4):  # model.sample fixes cores=1; run it with cores=4 by wrapping pm.sample
        monkeypatch.setattr(model.pm, "sample", lambda *a, cores=cores, **k: real(*a, **{**k, "cores": cores}))
        res, rc = run.execute(params, tmp_path / str(cores), SHA, inputs=inputs, outcomes=("any_injury",))
        assert rc == 0
        out[cores] = res["claims"]
    note(f"cores: cores=1 vs cores=4 claims identical {out[1] == out[4]}")
    assert out[1] == out[4]
