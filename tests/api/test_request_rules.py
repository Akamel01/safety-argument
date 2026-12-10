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


def test_auth_checked_before_request_rules(client, effects):
    r = client.post("/v1/probe", content=b"x" * (LIMIT + 1), headers={"Content-Type": "text/plain"})
    assert (r.status_code, r.json()) == (401, {"error": "unauthorized"})
    assert effects == []
