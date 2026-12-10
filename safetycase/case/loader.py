"""Read case.yaml and defeaters.yaml (T048).

A directory holds `case.yaml` and an optional `defeaters.yaml`. A file path is the case itself; its defeaters
sit beside it as `defeaters.yaml` (when the file is named case.yaml) or `<stem>.defeaters.yaml` (fixtures).
The worker exports a ref with `git archive` and passes the directory.
"""
from pathlib import Path

import yaml


class _Loader(yaml.SafeLoader):
    """SafeLoader that refuses a repeated key (PyYAML silently keeps the last one)."""

    def construct_mapping(self, node, deep=False):
        seen = set()
        for k, _ in node.value:
            key = self.construct_object(k, deep=True)
            if key in seen:
                raise ValueError(f"duplicate id {key}")
            seen.add(key)
        return super().construct_mapping(node, deep)


def _read(path):
    try:
        return yaml.load(Path(path).read_text(), _Loader)
    except yaml.YAMLError as e:
        raise ValueError(f"{path}: not valid YAML: {e}") from e


def load(path):
    """Return (case, defeaters). Raises OSError or ValueError on an unreadable or malformed file."""
    p = Path(path)
    if p.is_dir():
        case_path, def_path = p / "case.yaml", p / "defeaters.yaml"
    elif p.name == "case.yaml":
        case_path, def_path = p, p.with_name("defeaters.yaml")
    else:
        case_path, def_path = p, p.with_name(f"{p.stem}.defeaters.yaml")
    case = _read(case_path)
    if case is None:
        raise ValueError(f"{case_path}: file is empty")
    if not isinstance(case, dict):
        raise ValueError(f"{case_path}: not a YAML map of elements")
    defeaters = _read(def_path) if def_path.exists() else []
    return case, [] if defeaters is None else defeaters
