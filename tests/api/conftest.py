"""T139: local ES256 keys, a stand-in JWKS and a token minter. No real Papyrus or Supabase value appears here."""
import base64
import hashlib
import hmac
import json
import time

import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import APIRouter, Request
from fastapi.testclient import TestClient
from pydantic import BaseModel

from safetycase.api.app import create_app
from safetycase.api.auth import owner_router

ISS = "https://auth.test.invalid/auth/v1"
AUD = "test-audience"
CLIENT_ID = "test-client-id"
OWNER_SUB = "00000000-0000-4000-8000-000000000001"
OTHER_SUB = "00000000-0000-4000-8000-000000000002"
KID = "test-key-1"


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def _public_jwk(key, kid: str | None, **extra) -> dict:
    jwk = json.loads(jwt.algorithms.ECAlgorithm.to_jwk(key.public_key()))
    jwk = {**jwk, "use": "sig", "alg": "ES256", **extra}
    if kid is not None:
        jwk["kid"] = kid
    return jwk


@pytest.fixture(autouse=True)
def api_env(monkeypatch):
    monkeypatch.setenv("OWNER_SUB", OWNER_SUB)
    monkeypatch.setenv("AUTH_ISSUER", ISS)
    monkeypatch.setenv("AUTH_AUDIENCE", AUD)
    monkeypatch.setenv("AUTH_CLIENT_IDS", CLIENT_ID)


@pytest.fixture(scope="session")
def signing_key():
    return ec.generate_private_key(ec.SECP256R1())


@pytest.fixture(scope="session")
def other_key():
    return ec.generate_private_key(ec.SECP256R1())


class Jwks:
    """Stand-in JWKS endpoint: counts fetches, can be taken down or made to return garbage."""

    def __init__(self, keys: dict):
        self.keys, self.calls, self.down, self.garbage, self.extra = keys, 0, False, False, []

    def __call__(self) -> dict:
        self.calls += 1
        if self.down:
            raise ConnectionError("jwks unreachable")
        if self.garbage:
            return {"keys": "not a list"}
        return {"keys": [_public_jwk(k, kid) for kid, k in self.keys.items()] + self.extra}


class Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now

    def advance(self, seconds: float):
        self.now += seconds


@pytest.fixture
def jwks(signing_key):
    return Jwks({KID: signing_key})


@pytest.fixture
def clock():
    return Clock()


@pytest.fixture
def effects():
    """Records every time an owner handler actually runs: it must stay empty when auth or request rules reject."""
    return []


@pytest.fixture
def app(jwks, clock, effects):
    app = create_app(fetch_jwks=jwks, clock=clock)
    router: APIRouter = owner_router()

    @router.get("/probe")
    def get_probe():
        effects.append("get")
        return {"ok": True}

    @router.post("/probe")
    async def post_probe(request: Request):
        size = len(await request.body())  # read first: a 413 must fire before the handler does anything
        effects.append("post")
        return {"size": size}

    class Item(BaseModel):
        name: str

    @router.post("/items")
    def post_item(item: Item):  # a real body model, like POST /runs: FastAPI parses the body before the handler
        effects.append("item")
        return {"name": item.name}

    @router.put("/probe")
    async def put_probe(request: Request):
        size = len(await request.body())  # read first: a 413 must fire before the handler does anything
        effects.append("put")
        return {"size": size}

    @router.get("/probe/{n}")
    def get_probe_n(n: int):
        effects.append("get-n")
        return {"n": n}

    app.include_router(router, prefix="/v1")
    return app


@pytest.fixture
def client(app):
    return TestClient(app)


@pytest.fixture
def mint(signing_key):
    """mint(**overrides) returns a signed owner token. drop=("exp",) removes claims; key/kid pick the signer."""

    def _mint(*, sub=OWNER_SUB, exp_in=300, drop=(), key=None, kid=KID, **claims):
        now = int(time.time())
        payload = {"iss": ISS, "aud": AUD, "sub": sub, "client_id": CLIENT_ID, "iat": now, "exp": now + exp_in}
        payload.update(claims)
        for name in drop:
            payload.pop(name, None)
        return jwt.encode(payload, key or signing_key, algorithm="ES256", headers={"kid": kid})

    return _mint


@pytest.fixture
def forge(signing_key):
    """Hand-built tokens with a chosen alg, because PyJWT refuses to sign none or key-confusion HS256."""

    def _forge(alg: str):
        now = int(time.time())
        payload = {"iss": ISS, "aud": AUD, "sub": OWNER_SUB, "client_id": CLIENT_ID, "exp": now + 300}
        head = _b64(json.dumps({"alg": alg, "typ": "JWT", "kid": KID}).encode())
        body = _b64(json.dumps(payload).encode())
        signing_input = f"{head}.{body}".encode()
        if alg == "HS256":  # classic confusion: HMAC keyed with the public key
            pem = signing_key.public_key().public_bytes(
                serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
            )
            sig = _b64(hmac.new(pem, signing_input, hashlib.sha256).digest())
        else:
            sig = ""
        return f"{head}.{body}.{sig}"

    return _forge


@pytest.fixture
def jwk():
    return _public_jwk


@pytest.fixture
def bearer():
    return lambda token: {"Authorization": f"Bearer {token}"}
