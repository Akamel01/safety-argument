"""Load data/inputs.yaml and reject any value without a source (FR-012)."""
from pathlib import Path

import yaml

SOURCE_FIELDS = ("cite", "locator", "url")
SECTIONS = ("cities", "vru_hub", "odd", "parameters", "sgo_fixture")


class InputsError(ValueError):
    pass


def _walk(node, path, out):
    """Every dict holding a `value` key must hold a complete `source`; collect value paths."""
    if isinstance(node, dict):
        if "value" in node:
            src = node.get("source")
            if not isinstance(src, dict):
                raise InputsError(f"{path}: value has no source")
            for f in SOURCE_FIELDS:
                if not str(src.get(f) or "").strip():
                    raise InputsError(f"{path}: source has no {f}")
            out.append(path)
            return
        for k, v in node.items():
            if path == "" and k == "sources":
                continue
            _walk(v, f"{path}.{k}" if path else str(k), out)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            _walk(v, f"{path}[{i}]", out)


def load(path):
    """Return the parsed inputs; raise InputsError naming the path of the first unsourced value."""
    d = yaml.safe_load(Path(path).read_text())
    if not isinstance(d, dict):
        raise InputsError(f"{path}: not a YAML map")
    for s in SECTIONS:
        if s not in d:
            raise InputsError(f"{s}: section missing")
    paths = []
    _walk(d, "", paths)
    d["_value_count"] = len(paths)
    return d
