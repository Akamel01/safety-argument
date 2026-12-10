"""T183 (FR-055, FR-035): JWKS cache for 10 minutes; fail closed with 503 when no key can be had."""
UNAVAILABLE = {"error": {"code": "auth_unavailable", "message": "Authentication is temporarily unavailable."}}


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


def test_stale_key_still_verifies_when_refetch_fails(client, jwks, clock, mint, bearer):
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    jwks.down = True
    clock.advance(700)
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200


def test_stale_cache_cannot_vouch_for_unknown_key(client, jwks, clock, mint, other_key, bearer):
    assert client.get("/v1/probe", headers=bearer(mint())).status_code == 200
    jwks.down = True
    clock.advance(700)
    assert client.get("/v1/probe", headers=bearer(mint(kid="rotated", key=other_key))).status_code == 503
