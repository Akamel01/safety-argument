"""T189 (FR-060): owner POST content type and size limits."""
LIMIT = 16 * 1024


def test_post_content_type_415(client, effects, mint, bearer):
    for ctype in ("text/plain", "application/x-www-form-urlencoded", "application/jsonx"):
        r = client.post("/v1/probe", content=b"{}", headers={**bearer(mint()), "Content-Type": ctype})
        assert r.status_code == 415, ctype
        assert r.json()["error"]["code"] == "unsupported_media_type"
    r = client.post("/v1/probe", content=b"{}", headers=bearer(mint()))  # no content type at all
    assert r.status_code == 415
    assert effects == []


def test_post_json_charset_accepted(client, mint, bearer):
    headers = {**bearer(mint()), "Content-Type": "application/json; charset=utf-8"}
    assert client.post("/v1/probe", content=b"{}", headers=headers).status_code == 200


def test_post_body_413(client, effects, mint, bearer):
    headers = {**bearer(mint()), "Content-Type": "application/json"}
    assert client.post("/v1/probe", content=b"x" * LIMIT, headers=headers).status_code == 200  # exactly 16 KB passes
    effects.clear()
    r = client.post("/v1/probe", content=b"x" * (LIMIT + 1), headers=headers)
    assert r.status_code == 413
    assert r.json()["error"]["code"] == "payload_too_large"
    assert effects == []


def test_post_body_413_chunked_without_content_length(client, effects, mint, bearer):
    headers = {**bearer(mint()), "Content-Type": "application/json"}

    def chunks():
        for _ in range(LIMIT // 1024 + 2):
            yield b"x" * 1024

    assert client.post("/v1/probe", content=chunks(), headers=headers).status_code == 413
    assert effects == []


def test_put_gets_the_same_guards(client, effects, mint, bearer):
    r = client.put("/v1/probe", content=b"{}", headers={**bearer(mint()), "Content-Type": "text/plain"})
    assert r.status_code == 415
    headers = {**bearer(mint()), "Content-Type": "application/json"}
    assert client.put("/v1/probe", content=b"x" * (LIMIT + 1), headers=headers).status_code == 413
    assert effects == []


def test_unauthenticated_2mb_post_is_401_not_422_or_413(client, effects):
    """B1: auth runs before the body is read or parsed, on a route with a body model."""
    big = b'{"name": "' + b"x" * 2_000_000 + b'"}'
    headers = {"Content-Type": "application/json"}
    assert client.post("/v1/items", content=big, headers=headers).status_code == 401
    chunked = iter([big[:1_000_000], big[1_000_000:]])
    assert client.post("/v1/items", content=chunked, headers=headers).status_code == 401
    assert effects == []


def test_unauthenticated_malformed_json_is_401(client, effects):
    r = client.post("/v1/items", content=b"{not json", headers={"Content-Type": "application/json"})
    assert (r.status_code, r.json()) == (401, {"error": "unauthorized"})
    assert effects == []


def test_authenticated_oversized_body_model_post_is_413(client, effects, mint, bearer):
    headers = {**bearer(mint()), "Content-Type": "application/json"}
    big = b'{"name": "' + b"x" * (LIMIT + 10) + b'"}'
    r = client.post("/v1/items", content=big, headers=headers)
    assert (r.status_code, r.json()["error"]["code"]) == (413, "payload_too_large")
    assert effects == []


def test_authenticated_chunked_oversized_body_model_post_is_413(client, effects, mint, bearer):
    headers = {**bearer(mint()), "Content-Type": "application/json"}

    def chunks():
        yield b'{"name": "'
        for _ in range(LIMIT // 1024 + 2):
            yield b"x" * 1024
        yield b'"}'

    assert client.post("/v1/items", content=chunks(), headers=headers).status_code == 413
    assert effects == []


def test_lying_content_length_is_still_413(client, effects, mint, bearer):
    headers = {**bearer(mint()), "Content-Type": "application/json", "Content-Length": "10"}
    r = client.post("/v1/items", content=b'{"name": "' + b"x" * (LIMIT * 2) + b'"}', headers=headers)
    assert r.status_code == 413
    assert effects == []


def test_valid_body_model_post_passes(client, mint, bearer):
    r = client.post("/v1/items", json={"name": "a"}, headers=bearer(mint()))
    assert (r.status_code, r.json()) == (200, {"name": "a"})


def test_auth_checked_before_request_rules(client, effects):
    r = client.post("/v1/probe", content=b"x" * (LIMIT + 1), headers={"Content-Type": "text/plain"})
    assert (r.status_code, r.json()) == (401, {"error": "unauthorized"})
    assert effects == []
