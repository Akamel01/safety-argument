"""#96: `site verify` polls with backoff past a stale edge and bypasses caches. Stub site on localhost."""
import hashlib
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest

from safetycase import cli

OLD, NEW = b'{"v":1}', b'{"v":2}'


def digest(b):
    return hashlib.sha256(b).hexdigest()


@pytest.fixture
def site():
    """Serves the old snapshot for the first `stale` fetches of snapshot.json, then the new one."""
    state = {"stale": 0, "seen": []}

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            path = self.path.split("?")[0]
            if self.headers.get("User-Agent", "").startswith("Python-urllib"):  # Cloudflare's bot rule does this (#96)
                self.send_response(403)
                self.end_headers()
                return
            if path == "/snapshot.json":
                state["seen"].append((self.path, self.headers.get("Cache-Control")))
            body = OLD if len(state["seen"]) <= state["stale"] else NEW
            if path == "/snapshot.sha256":
                body = (digest(body) + "\n").encode()
            self.send_response(200)
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    state["url"] = f"http://127.0.0.1:{server.server_port}"
    yield state
    server.shutdown()
    server.server_close()


def verify(url, *args):
    with pytest.raises(SystemExit) as e:
        cli.main(["site", "verify", url, "--expect", digest(NEW), "--delay", "0.01", *args])
    return e.value.code


def test_verify_polls_until_the_new_snapshot_is_served(site):
    site["stale"] = 4  # more than the three fixed attempts of the first release
    assert verify(site["url"], "--timeout", "1") == 0
    paths = [p for p, _ in site["seen"]]
    assert len(paths) == 5 and len(set(paths)) == 5  # a fresh query string on every fetch
    assert {h for _, h in site["seen"]} == {"no-cache"}


def test_verify_gives_up_at_the_deadline(site, capsys):
    site["stale"] = 10**9
    start = time.monotonic()
    assert verify(site["url"], "--timeout", "0.2") == 1
    assert 0.2 <= time.monotonic() - start < 1
    assert digest(OLD) in capsys.readouterr().err
