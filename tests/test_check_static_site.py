"""S1: scripts/check_static_site.py fails a web/out that carries an API URL, fixture data, the state switch,
the gallery, a Set-Cookie, an empty prerendered page, or an owner chunk in guest files (T090, FR-034, SC-012)."""
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
PAGE = "<html><main><h1>Title</h1><p>" + "word " * 60 + "</p></main></html>"


def check(out):
    script = str(ROOT / "scripts/check_static_site.py")
    return subprocess.run([sys.executable, "-I", script, str(out)], capture_output=True, text=True)


@pytest.fixture
def site(tmp_path):
    out = tmp_path / "out"
    (out / "_next/static/chunks").mkdir(parents=True)
    (out / "_next/static/chunks/guest.js").write_text("console.log('guest')")
    (out / "index.html").write_text(PAGE + '<script src="/_next/static/chunks/guest.js"></script>')
    (out / "snapshot.json").write_text('{"meta": {"run_id": "toy-0001"}}')
    return out


def test_clean_site_passes(site):
    r = check(site)
    assert r.returncode == 0, r.stdout + r.stderr


@pytest.mark.parametrize("route", ["owner", "skeleton"])
def test_plain_build_has_no_owner_or_skeleton_route(site, route):
    (site / route).mkdir()
    (site / route / "index.html").write_text(PAGE)
    r = check(site)
    assert r.returncode == 1 and f"{route}/" in r.stdout


@pytest.mark.parametrize("name,text,needle", [
    ("api.js", "fetch('https://api.example.com/v1/runs')", "API"),
    ("api2.js", "fetch('/api/runs')", "API"),
    ("api3.js", 'fetch("/api")', "API"),
    ("api4.js", 'x="https://safety-api.papyrus-ai.net/v1"', "API"),
    ("api5.js", "https://abc.supabase.co/rest", "API"),
    ("api6.js", "http://localhost:8000/x", "API"),
    ("fx.js", "run_id: 'fixture-0001'", "fixture-0001"),
    ("fr.js", "runs=['fx-run-0003']", "fx-run-"),
    ("fr.html", "<p>fx-run-0001</p>", "fx-run-"),
    ("m.svg", "<svg>fx-run-1</svg>", "fx-run-"),
    ("sw.js", "Prototype states for", "state switch"),
    ("g.html", "<h1>Primitives gallery</h1>", "gallery"),
    ("c.html", "<script>/* Set-Cookie: a=b */</script>", "Set-Cookie"),
    ("_headers", "/*\n  Set-Cookie: a=b\n", "Set-Cookie"),
    ("s.js", '{clause_text:"x"}', "paywalled"),
    ("s.json", '{"standard_text": "x"}', "paywalled"),
])
def test_violation_fails(site, name, text, needle):
    (site / name).write_text(text)
    r = check(site)
    assert r.returncode != 0
    assert needle.lower() in (r.stdout + r.stderr).lower()


@pytest.mark.parametrize("name,text", [
    ("ok.js", "https://fonts.googleapis.com/css"),
    ("ok.html", '<a href="/api.html">api page</a> <a href="/apiary/">x</a>'),
    ("ok.json", '{"clause": "4.2"}'),
])
def test_near_misses_pass(site, name, text):
    (site / name).write_text(text)
    r = check(site)
    assert r.returncode == 0, r.stdout + r.stderr


def test_gallery_route_fails(site):
    (site / "gallery").mkdir()
    (site / "gallery/index.html").write_text(PAGE)
    r = check(site)
    assert r.returncode != 0
    assert "gallery" in r.stdout + r.stderr


@pytest.mark.parametrize("path", ["argument/index.html", "argument/index.txt"])
def test_guest_file_referencing_owner_chunk_fails(site, path):
    (site / "_next/static/chunks/owner.js").write_text("const r='fx-run-0001'")
    (site / "argument").mkdir()
    (site / path).write_text(PAGE + 'self.__next_f.push(["/_next/static/chunks/owner.js"])')
    r = check(site)
    assert r.returncode != 0
    assert "owner chunk" in r.stdout + r.stderr


@pytest.mark.parametrize("html", [
    "<html><main></main></html>",
    "<html><main><p>" + "word " * 60 + "</p></main></html>",
    "<html></html>",
])
def test_empty_prerendered_main_fails(site, html):
    (site / "confidence").mkdir()
    (site / "confidence/index.html").write_text(html)
    r = check(site)
    assert r.returncode != 0
    assert "prerendered" in r.stdout + r.stderr


def test_missing_out_dir_fails(tmp_path):
    assert check(tmp_path / "nope").returncode != 0
