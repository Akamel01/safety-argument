"""Helpers for the claim status tests (T068, T069): build a case, defeaters and results, run `safetycase assemble`."""
import contextlib
import io
import json
import types
from pathlib import Path

import pytest
import yaml
from jsonschema import Draft202012Validator

from safetycase import cli

ROOT = Path(__file__).resolve().parents[2]
SNAPSHOT_V = Draft202012Validator(json.loads((ROOT / "schema/snapshot.schema.json").read_text()))
SPREADS = [0, 0.2, 0.4]
THRESHOLD = 0.875  # dyadic numbers keep the boundary cases exact in binary floating point
OK = (0.96875, 0.0078125)  # (P(RR<1), MCSE): 0.96875 - 0.015625 = 0.953125 >= 0.875
WORSE = (0.03125, 0.0078125)  # P(RR>1) = 0.96875: the fleet is worse than humans
FAIL = (0.5, 0.0078125)  # criterion fails, far from the threshold: no label

RR = {"x-rate-ratio": {"city": "phoenix", "outcome": "any_injury"}}


def cell(p_lt1, mcse):
    return {"median": 1.0, "ci95": [0.5, 1.5], "p_lt1": p_lt1, "p_gt1": 1 - p_lt1, "mcse": mcse, "ess_i": 1000.0,
            "n_lt1": 1000}


def results(**by_claim):
    """results(phoenix_injury=[OK, OK, OK]): one (p_lt1, mcse) per spread, or a single pair used for all."""
    claims = {}
    for key, cells in by_claim.items():
        cells = [cells] * len(SPREADS) if isinstance(cells, tuple) else cells
        name = key.replace("_injury", ".any_injury")
        claims[name] = {f"{s:g}": cell(*c) for s, c in zip(SPREADS, cells, strict=True)}
    return {"run_id": "status-0001", "status": "ok", "claims": claims,
            "params": {"ref": "release", "threshold": THRESHOLD, "spreads": SPREADS, "mu_sd": 1, "tau_scale": 0.5,
                       "seed": 1}}


STD = [{"standard": "gsn3", "clause": "all", "title": "GSN Community Standard", "relation": "addresses", "level": "P"}]


def with_std(case, defeaters):
    """Give every claim, strategy, SPI and defeater one reference, so a toy case passes the FR-045 build rule."""
    case = {i: {**e, "x-std": STD} if i.startswith(("G-", "S-")) or "x-spi" in e else e for i, e in case.items()}
    return case, [{**d, "x-std": STD} for d in defeaters]


def leaf_case():
    """A rate-ratio claim as the root, with one evidence element."""
    return {"G-top": {"text": "Rate-ratio claim.", "supportedBy": "Sn-ev", **RR}, "Sn-ev": {"text": "Evidence."}}


def defeater(target, status="open", type="rebutting", id="D-1"):
    return {"id": id, "type": type, "target": target, "status": status, "reason": "Toy reason."}


def run_assemble(tmp_path, case, res, defeaters=()):
    """Run `safetycase assemble` on the three inputs; return the finished process and the snapshot path."""
    case, defeaters = with_std(case, defeaters)
    (tmp_path / "case.yaml").write_text(yaml.safe_dump(case))
    (tmp_path / "defeaters.yaml").write_text(yaml.safe_dump(list(defeaters)))
    (tmp_path / "results.json").write_text(json.dumps(res))
    out = tmp_path / "snapshot.json"
    # in process: the command itself (`safetycase assemble`), without paying interpreter start-up for every case
    err = io.StringIO()
    with contextlib.redirect_stderr(err), pytest.raises(SystemExit) as exit_:
        cli.main(["assemble", "--case", str(tmp_path / "case.yaml"), "--results", str(tmp_path / "results.json"),
                  "--out", str(out)])
    return types.SimpleNamespace(returncode=exit_.value.code, stderr=err.getvalue()), out


def assemble(tmp_path, case, res, defeaters=()):
    """Return the snapshot's `claims` section, after checking the whole snapshot against the schema."""
    r, out = run_assemble(tmp_path, case, res, defeaters)
    assert r.returncode == 0, r.stderr
    snap = json.loads(out.read_text())
    assert list(SNAPSHOT_V.iter_errors(snap)) == []
    return snap["claims"]
