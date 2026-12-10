"""The standards catalogue, data/standards.yaml (ADR 0022, FR-045, FR-050): clause number and title only."""
from pathlib import Path

import yaml

DEFAULT = Path(__file__).resolve().parents[2] / "data" / "standards.yaml"
REQUIRED = ("standard_title", "edition", "clause", "title", "source_url", "level")
# no field may hold clause text (FR-050): unknown fields are refused; source_note: what a SECONDARY title rests on
OPTIONAL = ("edition_note", "licence_note", "source_note")
LEVELS = ("P", "OP", "TOC", "SECONDARY")
EDITION_NOTE = "Ed. 3 numbering to be confirmed"  # FR-051, the UL 4600 marker
NOTICE = "illustrative trace, not a conformance assessment"


def load(path=DEFAULT):
    """Entries keyed `<standard>:<clause>`, each with `standard` added. Raises ValueError naming the key."""
    try:
        raw = yaml.safe_load(Path(path).read_text())
    except yaml.YAMLError as e:
        raise ValueError(f"{path}: not valid YAML: {e}") from e
    if not isinstance(raw, dict) or not raw:
        raise ValueError(f"{path}: not a map of catalogue entries")
    out = {}
    for key, e in raw.items():
        std, _, clause = str(key).partition(":")
        if not isinstance(e, dict):
            raise ValueError(f"{path}: {key}: not a map")
        if missing := [f for f in REQUIRED if not e.get(f)]:
            raise ValueError(f"{path}: {key}: no {', '.join(missing)}")
        if extra := sorted(set(e) - set(REQUIRED) - set(OPTIONAL)):
            raise ValueError(f"{path}: {key}: field {', '.join(extra)} is not allowed (titles only, FR-050)")
        if e["level"] not in LEVELS:
            raise ValueError(f"{path}: {key}: level {e['level']!r} is not one of {', '.join(LEVELS)}")
        if e["clause"] != clause or not std:
            raise ValueError(f"{path}: {key}: key must be <standard>:<clause> with this entry's clause {e['clause']!r}")
        if std == "ul4600" and e.get("edition_note") != EDITION_NOTE:
            raise ValueError(f"{path}: {key}: UL 4600 entries carry edition_note {EDITION_NOTE!r} (FR-051)")
        if e["level"] == "SECONDARY" and not e.get("source_note"):
            raise ValueError(f"{path}: {key}: a SECONDARY row needs a source_note (FR-048)")
        out[key] = {"standard": std, **e}
    return out
