"""S1: scripts/check_static_site.py fails a web/out that carries an API URL, fixture data, the state switch,
the gallery, a Set-Cookie, or an owner chunk in guest HTML (T090, FR-034, SC-004, SC-012)."""
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def check(out):
    script = str(ROOT / "scripts/check_static_site.py")
    return subprocess.run([sys.executable, "-I", script, str(out)], capture_output=True, text=True)


@pytest.fixture
def site(tmp_path):
    out = tmp_path / "out"
    (out / "_next/static/chunks").mkdir(parents=True)
    (out / "owner").mkdir()
    (out / "_next/static/chunks/guest.js").write_text("console.log('guest')")
    (out / "_next/static/chunks/owner.js").write_text("const r='fx-run-0001'")
    (out / "index.html").write_text('<html><script src="/_next/static/chunks/guest.js"></script>Home</html>')
    (out / "owner/index.html").write_text('<html><script src="/_next/static/chunks/owner.js"></script>Owner</html>')
    (out / "snapshot.json").write_text('{"meta": {"run_id": "toy-0001"}}')
    return out


def test_clean_site_passes(site):
    r = check(site)
    assert r.returncode == 0, r.stdout + r.stderr


@pytest.mark.parametrize("name,text,needle", [
    ("api.js", "fetch('https://api.example.com/v1/runs')", "API"),
    ("api2.js", "fetch('/api/runs')", "API"),
    ("fx.js", "run_id: 'fixture-0001'", "fixture-0001"),
    ("sw.js", "Prototype states for", "state switch"),
    ("g.html", "<h1>Primitives gallery</h1>", "gallery"),
    ("c.html", "<script>/* Set-Cookie: a=b */</script>", "Set-Cookie"),
])
def test_violation_fails(site, name, text, needle):
    (site / name).write_text(text)
    r = check(site)
    assert r.returncode != 0
    assert needle.lower() in (r.stdout + r.stderr).lower()


def test_gallery_route_fails(site):
    (site / "gallery").mkdir()
    (site / "gallery/index.html").write_text("<html></html>")
    r = check(site)
    assert r.returncode != 0
    assert "gallery" in r.stdout + r.stderr


def test_guest_html_referencing_owner_chunk_fails(site):
    (site / "argument").mkdir()
    (site / "argument/index.html").write_text('<html><script src="/_next/static/chunks/owner.js"></script></html>')
    r = check(site)
    assert r.returncode != 0
    assert "owner chunk" in r.stdout + r.stderr


def test_paywalled_standard_text_in_out_fails(site):
    (site / "snapshot.json").write_text('{"clause_text": "..."}')
    r = check(site)
    assert r.returncode != 0


def test_missing_out_dir_fails(tmp_path):
    assert check(tmp_path / "nope").returncode != 0
