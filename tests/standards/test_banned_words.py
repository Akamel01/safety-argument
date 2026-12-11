"""S1 T108: no conformance wording a visitor can read, and the catalogue holds no clause text (FR-049, FR-050)."""
import re
import subprocess
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
BANNED = re.compile(r"conforms to|compliant with|complies with|certified", re.I)
SKIP = {"node_modules", ".next", "out", "test-results", "playwright-report"}
BINARY = {".png", ".ico", ".woff", ".woff2", ".jpg", ".svg"}
FIELDS = {"standard_title", "edition", "clause", "title", "source_url", "level", "edition_note", "licence_note",
          "source_note"}


def hits(path):
    return [f"{path.relative_to(ROOT) if path.is_relative_to(ROOT) else path}: {m.group(0)}"
            for m in BANNED.finditer(path.read_text(errors="ignore"))]


def test_web_has_no_banned_words():
    found = []
    for p in (ROOT / "web").rglob("*"):
        rel = p.relative_to(ROOT / "web")
        if p.is_file() and not SKIP & set(rel.parts) and p.suffix not in BINARY:
            found += hits(p)
    assert not found, found


def test_snapshot_has_no_banned_words(tmp_path):
    out = tmp_path / "s.json"
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "assemble", "--results",
                        str(ROOT / "tests/fixtures/toy-results.json"), "--out", str(out)],
                       cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert not hits(out)


def test_rendered_walkthrough_has_no_banned_words(tmp_path):  # the render is not committed, so CI renders it here
    out = tmp_path / "w.md"
    r = subprocess.run(["uv", "run", "--quiet", "safetycase", "assemble", "--results",
                        str(ROOT / "tests/fixtures/toy-results.json"), "--out", str(tmp_path / "s.json"),
                        "--walkthrough-out", str(out)], cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert out.read_text() and not hits(out)
    assert not hits(ROOT / "docs/walkthrough.tmpl.md")


def test_catalogue_has_no_banned_words():
    assert not hits(ROOT / "data/standards.yaml")


def test_catalogue_holds_clause_number_and_title_only():
    cat = yaml.safe_load((ROOT / "data/standards.yaml").read_text())
    assert cat
    for key, entry in cat.items():
        assert set(entry) <= FIELDS, f"{key}: {sorted(set(entry) - FIELDS)}"
        assert len(entry["title"]) <= 120, f"{key}: title is too long to be only a title"
