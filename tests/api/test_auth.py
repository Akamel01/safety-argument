"""T138 (FR-035, FR-036): owner auth. Every rejection is the same 401 and no handler runs."""
import logging
import time

import pytest

from .conftest import OTHER_SUB

UNAUTHORIZED = {"error": "unauthorized"}
ROUTES = [("GET", "/v1/probe"), ("POST", "/v1/probe")]


def call(client, method, path, headers):
    return client.request(method, path, headers=headers, **({"json": {}} if method == "POST" else {}))


def bad_tokens(mint, forge, other_key):
    return {
        "expired": mint(exp_in=-120),
        "bad_signature": mint(key=other_key),
        "wrong_iss": mint(iss="https://elsewhere.invalid/auth/v1"),
        "wrong_aud": mint(aud="someone-else"),
        "missing_sub": mint(drop=("sub",)),
        "missing_exp": mint(drop=("exp",)),
        "wrong_client_id": mint(client_id="another-client"),
        "missing_client_id": mint(drop=("client_id",)),
        "nbf_in_future": mint(nbf=int(time.time()) + 600),
        "unknown_kid": mint(kid="rotated-away"),
        "client_id_list": mint(client_id=["test-client-id"]),
        "client_id_dict": mint(client_id={"a": 1}),
        "sub_list": mint(sub=["x"]),
        "alg_none": forge("none"),
        "alg_hs256": forge("HS256"),
        "garbage": "not.a.jwt",
    }


@pytest.mark.parametrize("method,path", ROUTES)
def test_no_token_401(client, effects, method, path):
    r = call(client, method, path, {})
    assert (r.status_code, r.json()) == (401, UNAUTHORIZED)
    assert effects == []


@pytest.mark.parametrize("method,path", ROUTES)
def test_malformed_authorization_header_401(client, effects, mint, method, path):
    for value in ["Bearer", "Bearer ", f"Basic {mint()}", mint()]:
        r = call(client, method, path, {"Authorization": value})
        assert (r.status_code, r.json()) == (401, UNAUTHORIZED), value
    assert effects == []


@pytest.mark.parametrize("method,path", ROUTES)
@pytest.mark.parametrize(
    "case",
    ["expired", "bad_signature", "wrong_iss", "wrong_aud", "missing_sub", "missing_exp", "wrong_client_id",
     "missing_client_id", "nbf_in_future", "unknown_kid", "client_id_list", "client_id_dict", "sub_list",
     "alg_none", "alg_hs256", "garbage"],
)
def test_bad_token_401_identical_body(client, effects, mint, forge, other_key, bearer, method, path, case):
    token = bad_tokens(mint, forge, other_key)[case]
    r = call(client, method, path, bearer(token))
    assert r.status_code == 401
    assert r.content == b'{"error":"unauthorized"}'  # byte-identical whichever check failed
    assert effects == []


@pytest.mark.parametrize("method,path", ROUTES)
def test_valid_owner_token_passes(client, effects, mint, bearer, method, path):
    assert call(client, method, path, bearer(mint())).status_code == 200
    assert len(effects) == 1


@pytest.mark.parametrize("method,path", ROUTES)
def test_non_owner_403(client, effects, mint, bearer, method, path):
    r = call(client, method, path, bearer(mint(sub=OTHER_SUB)))
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "forbidden"
    assert effects == []


def test_owner_sub_unset_fails_closed(client, effects, mint, bearer, monkeypatch):
    monkeypatch.delenv("OWNER_SUB")
    r = client.get("/v1/probe", headers=bearer(mint()))
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "auth_unavailable"
    assert effects == []


def test_healthz_public(client):
    r = client.get("/v1/healthz")
    assert (r.status_code, r.json()) == (200, {"ok": True})


def test_expiry_leeway_60s(client, mint, bearer):
    assert client.get("/v1/probe", headers=bearer(mint(exp_in=-30))).status_code == 200
    assert client.get("/v1/probe", headers=bearer(mint(exp_in=-90))).status_code == 401


def test_nbf_leeway_60s(client, mint, bearer):
    now = int(time.time())
    assert client.get("/v1/probe", headers=bearer(mint(nbf=now + 30))).status_code == 200
    assert client.get("/v1/probe", headers=bearer(mint(nbf=now + 90))).status_code == 401


def test_405_keeps_allow_header(client):
    r = client.post("/v1/healthz")
    assert r.status_code == 405
    assert "GET" in r.headers["allow"]


def test_error_shape(client, mint, bearer):
    r = client.get("/v1/no-such-route", headers=bearer(mint()))
    assert r.status_code == 404
    assert set(r.json()) == {"error"} and {"code", "message"} <= set(r.json()["error"])
    r = client.get("/v1/probe/not-a-number", headers=bearer(mint()))
    assert r.status_code == 422
    err = r.json()["error"]
    assert err["code"] == "validation_error" and err["message"] and err["fields"]


def test_logs_contain_no_token(client, mint, forge, other_key, bearer, caplog):
    caplog.set_level(logging.DEBUG)
    tokens = [mint(), mint(sub=OTHER_SUB), *bad_tokens(mint, forge, other_key).values()]
    for token in tokens:
        client.get("/v1/probe", headers=bearer(token))
    for token in tokens:
        for part in token.split("."):
            if len(part) > 8:  # header, payload and signature segments must not appear either
                assert part not in caplog.text
    assert "Bearer" not in caplog.text
    assert "alg_or_kid" in caplog.text  # the reason is logged, the token is not
