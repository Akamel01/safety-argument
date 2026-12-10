"""Load data/inputs.yaml: every value sourced (FR-012) and the whole file in the expected shape."""
import math
from pathlib import Path

import yaml

SOURCE_FIELDS = ("cite", "locator", "url")
SOURCE_KEYS = {*SOURCE_FIELDS, "note"}
OUTCOMES = ("any_injury", "airbag", "serious")
CITIES = ("phoenix", "san_francisco", "los_angeles")
VRU_TYPES = ("pedestrian", "cyclist", "motorcycle")

# Leaf kinds: num (finite, >= 0), int (finite integer >= 0), strs (list of non-empty strings), map (dict).
# A dict spec lists required keys; a key ending in "?" is optional.
OUTCOME = {"fleet_count": "int", "benchmark_kusano": "num", "benchmark_scanlon_static": "num",
           "benchmark_scanlon_static_observed?": "num"}
SHAPE = {
    "sources?": "sources",
    "cities": {c: {"miles_m": "num", "outcomes": {o: OUTCOME for o in OUTCOMES}} for c in CITIES},
    "vru_hub": {t: {"benchmark": "int", "fleet": "int"} for t in VRU_TYPES},
    "odd": {"dimensions": "strs", "city": "strs", "road_type": "strs"},
    "parameters": {"threshold": "num", "mu_sd": "num", "tau_scale": "num", "seed": "int"},
    "sgo_fixture": "map",
}


class InputsError(ValueError):
    pass


def _p(path, k):
    return f"{path}.{k}" if path else k


def _number(v):
    return isinstance(v, int | float) and not isinstance(v, bool) and math.isfinite(v) and v >= 0


def _check_source(src, path):
    if not isinstance(src, dict):
        raise InputsError(f"{path}: value has no source")
    for f in SOURCE_FIELDS:
        if not str(src.get(f) or "").strip():
            raise InputsError(f"{path}: source has no {f}")
    extra = set(src) - SOURCE_KEYS
    if extra:
        raise InputsError(f"{path}: source has unknown key {sorted(extra)[0]}")
    if not str(src["url"]).startswith("https://"):
        raise InputsError(f"{path}: source url must start with https://")


def _check_value(v, kind, path):
    ok = {
        "num": lambda: _number(v),
        "int": lambda: _number(v) and float(v).is_integer() and not isinstance(v, float),
        "strs": lambda: isinstance(v, list) and v and all(isinstance(s, str) and s.strip() for s in v),
        "map": lambda: isinstance(v, dict),
    }[kind]()
    if not ok:
        raise InputsError(f"{path}: value is not a valid {kind}: {v!r}")


def _check(node, spec, path, counter):
    if isinstance(spec, str):  # a leaf: {value, source}
        if not isinstance(node, dict):
            raise InputsError(f"{path}: expected {{value, source}}, found a bare {type(node).__name__}")
        extra = set(node) - {"value", "source"}
        if extra:
            raise InputsError(f"{path}.{sorted(extra)[0]}: unknown key")
        if "value" not in node:
            raise InputsError(f"{path}: no value")
        _check_source(node.get("source"), path)
        _check_value(node["value"], spec, path)
        counter[0] += 1
        return
    if not isinstance(node, dict):
        raise InputsError(f"{path}: expected a map")
    required = {k for k in spec if not k.endswith("?")}
    allowed = required | {k[:-1] for k in spec if k.endswith("?")}
    for k in node:
        if k not in allowed:
            raise InputsError(f"{_p(path, k)}: unknown key")
    for k in required:
        if k not in node:
            raise InputsError(f"{_p(path, k)}: missing")
    for k, v in node.items():
        sub = spec[k] if k in spec else spec[k + "?"]
        if sub == "sources":
            for name, src in (v or {}).items():
                _check_source(src, f"sources.{name}")
            continue
        _check(v, sub, _p(path, k), counter)


def load(path):
    """Return the parsed inputs; raise InputsError naming the path of the first problem."""
    d = yaml.safe_load(Path(path).read_text())
    if not isinstance(d, dict):
        raise InputsError(f"{path}: not a YAML map")
    counter = [0]
    _check(d, SHAPE, "", counter)
    d["_value_count"] = counter[0]
    return d
