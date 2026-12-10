"""T183 (FR-055, FR-035): JWKS cache for 10 minutes; fail closed with 503 when no key can be had."""
import httpx
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from safetycase.api import auth, config

UNAVAILABLE ={"error": {"code": "auth_unavailable", "message": "Authentication is temporarily unavailable."}}


def test_jwks_cached_ten_minutes(client, jwks, clock, mint, bearer):
    for _ in range(3):
        assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    assert jwks.calls == 1
    clock.advance(599)
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    assert jwks.calls == 1
    clock.advance(2)  # 601 s: the window has passed
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    assert jwks.calls == 2


def test_jwks_unavailable_fails_closed(client, jwks, effects, mint, bearer):
    jwks.down = True
    for method in ("get", "post"):
        r = getattr(client, method)("/v1/probe", headers=bearer(mint()))
        assert (r.status_code, r.json()) == (503, UNAVAILABLE)
    assert effects == []  # no run, no publication, nothing handled


def test_jwks_unavailable_unverifiable_token_not_accepted(client, jwks, effects, mint, other_key, bearer):
    jwks.down = True
    r = client.get("/v1/probe", headers=bearer(mint(key=other_key)))
    assert r.status_code == 503
    assert effects == []


def test_jwks_garbage_fails_closed(client, jwks, effects, mint, bearer):
    jwks.garbage = True
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 503
    assert effects == []


def test_cached_key_passes_inside_window_while_down(client, jwks, clock, mint, bearer):
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    jwks.down = True
    clock.advance(300)
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    assert jwks.calls == 1


def test_stale_key_fails_closed_after_window(client, jwks, clock, effects, mint, other_key, bearer):
    """B2: no grace period. 11 minutes after the last good fetch with the JWKS unreachable, every owner route is 503."""
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    jwks.down = True
    clock.advance(599)
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200  # still inside the window
    effects.clear()
    clock.advance(62)  # 11 minutes
    for token in (mint(), mint(kid="rotated", key=other_key)):  # known and unknown kid alike
        r = client.get("/v1/probe", headers=bearer(token))
        assert (r.status_code, r.json()["error"]["code"]) == (503, "auth_unavailable")
    assert effects == []


def test_stale_key_30_days_is_not_trusted(client, jwks, clock, mint, bearer):
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    jwks.down = True
    clock.advance(30 * 86400)
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 503


def test_failed_refresh_backs_off_30s(client, jwks, clock, mint, bearer):
    """S2: a down JWKS is fetched at most once per 30 s, not once per request."""
    jwks.down = True
    for _ in range(5):
        assert client.get("/v1/probe", headers=bearer(mint())).status_code == 503
    assert jwks.calls == 1
    clock.advance(31)
    client.get("/v1/probe", headers=bearer(mint()))
    assert jwks.calls == 2
    jwks.down = False
    clock.advance(31)
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200


def test_odd_jwks_entries_are_skipped(client, jwks, mint, bearer, jwk, other_key):
    """S3: a keyless, enc-use, wrong-alg or wrong-curve entry must not take down the good key."""
    p384 = ec.generate_private_key(ec.SECP384R1())
    jwks.extra = [
        jwk(other_key, None),
        jwk(other_key, "enc-key", use="enc"),
        jwk(other_key, "rs-key", alg="RS256"),
        jwk(p384, "p384-key"),
        "not even a dict",
    ]
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    # the skipped keys cannot verify anything
    assert client.get("/v1/probe", headers=bearer(mint(kid="enc-key", key=other_key))).status_code == 401


def test_jwks_with_no_usable_key_fails_closed(client, jwks, effects, mint, bearer, jwk, other_key):
    jwks.keys = {}
    jwks.extra = [jwk(other_key, "enc-key", use="enc")]
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 503
    assert effects == []


def test_jwks_url_must_be_https(monkeypatch):
    """S1: plain http only in dev."""
    monkeypatch.setenv("AUTH_JWKS_URL", "http://auth.test.invalid/jwks")
    with pytest.raises(config.ConfigMissing):
        config.load()
    monkeypatch.setenv("API_ENV", "dev")
    assert config.load().jwks_url.startswith("http://")
    monkeypatch.delenv("API_ENV")
    monkeypatch.setenv("AUTH_JWKS_URL", "https://auth.test.invalid/jwks")
    assert config.load().jwks_url.startswith("https://")


def test_jwks_fetch_is_capped_and_ignores_proxy_env(monkeypatch):
    """S1: 64 KB cap on the body; no proxy or .netrc from the environment, no redirects."""
    ok = httpx.MockTransport(lambda request: httpx.Response(200, json={"keys": []}))
    assert auth.http_fetch_jwks(transport=ok) == {"keys": []}
    big = httpx.MockTransport(lambda request: httpx.Response(200, content=b"x" * (64 * 1024 + 1)))
    with pytest.raises(ValueError):
        auth.http_fetch_jwks(transport=big)
    seen = {}
    real = httpx.Client

    def spy(*args, **kwargs):
        seen.update(kwargs)
        return real(*args, **kwargs)

    monkeypatch.setattr(httpx, "Client", spy)
    auth.http_fetch_jwks(transport=ok)
    assert seen["trust_env"] is False and seen["follow_redirects"] is False
