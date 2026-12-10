"""Owner authentication (ADR 0012, 0017): ES256 JWT against the Papyrus JWKS, owner means sub == OWNER_SUB.

Fail closed: any doubt is a 401 (identical body), no usable fresh key is a 503. Tokens are never logged.
Auth and the request rules run before FastAPI reads or parses a body (OwnerRoute).
"""
import json
import logging
import threading
import time
from collections.abc import Awaitable, Callable

import httpx
import jwt
from fastapi import APIRouter, Request, Response
from fastapi.routing import APIRoute
from starlette.concurrency import run_in_threadpool

from . import config
from .errors import ApiError, Unauthorized, check_request_rules

log = logging.getLogger("safetycase.api.auth")
JWKS_TTL = 600  # seconds, FR-055: no grace period after it
RETRY_AFTER_FAILURE = 30  # seconds between fetch attempts while the JWKS is down
MAX_JWKS_BYTES = 64 * 1024
FETCH_DEADLINE = 5.0  # seconds, total
LEEWAY = 60  # seconds on exp and nbf, FR-035


class AuthUnavailable(ApiError):
    def __init__(self):
        super().__init__(503, "auth_unavailable", "Authentication is temporarily unavailable.")


def http_fetch_jwks(transport: httpx.BaseTransport | None = None) -> dict:
    """GET the JWKS: no proxy or netrc from the environment, no redirects, 64 KB cap, 5 s overall."""
    deadline = time.monotonic() + FETCH_DEADLINE
    body = b""
    with httpx.Client(trust_env=False, follow_redirects=False, timeout=FETCH_DEADLINE, transport=transport) as client:
        with client.stream("GET", config.load().jwks_url) as r:
            r.raise_for_status()
            for chunk in r.iter_bytes():
                body += chunk
                if len(body) > MAX_JWKS_BYTES or time.monotonic() > deadline:
                    raise ValueError("jwks too large or too slow")
    return json.loads(body)


def _usable_keys(jwks: dict) -> dict:
    """kid to key for the ES256 signing keys on P-256; anything else in the set is skipped, not fatal."""
    keys = {}
    for k in jwks["keys"]:
        try:
            if (
                k["kty"] == "EC"
                and k["crv"] == "P-256"
                and isinstance(k.get("kid"), str)
                and k.get("use") in (None, "sig")
                and k.get("alg") in (None, "ES256")
            ):
                keys[k["kid"]] = jwt.algorithms.ECAlgorithm.from_jwk(json.dumps(k))
        except Exception:  # noqa: S112 - a malformed entry is skipped; no usable key at all fails closed below
            continue
    if not keys:
        raise ValueError("no usable keys")
    return keys


class JwksCache:
    def __init__(self, fetch: Callable[[], dict] = http_fetch_jwks, clock: Callable[[], float] = time.monotonic):
        self._fetch, self._clock = fetch, clock
        self._keys: dict | None = None
        self._fetched_at = 0.0
        self._retry_at = 0.0
        self._lock = threading.Lock()

    def key(self, kid: str):
        """The key for kid, or None if the fresh JWKS has no such key. No fresh JWKS (older than 10 minutes and
        not refreshable) is AuthUnavailable: a stale key is never used."""
        # ponytail: lock held across the fetch, bounded by the 5 s deadline and 30 s retry gate
        with self._lock:
            now = self._clock()
            if self._keys is None or now - self._fetched_at >= JWKS_TTL:
                self._keys = None
                if now < self._retry_at:
                    raise AuthUnavailable
                try:
                    self._keys, self._fetched_at = _usable_keys(self._fetch()), now
                except Exception as e:  # any failure, including a malformed JWKS
                    log.warning("jwks refresh failed: %s", type(e).__name__)
                    self._retry_at = now + RETRY_AFTER_FAILURE
                    raise AuthUnavailable from None
            return self._keys.get(kid)


def require_owner(request: Request) -> None:
    try:
        cfg = config.load()
    except config.ConfigMissing:
        log.error("auth settings missing")
        raise AuthUnavailable from None
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token or " " in token:
        raise Unauthorized("no_bearer_token")
    try:
        header = jwt.get_unverified_header(token)
    except jwt.InvalidTokenError:
        raise Unauthorized("malformed") from None
    kid = header.get("kid")
    if header.get("alg") != "ES256" or not isinstance(kid, str):
        raise Unauthorized("alg_or_kid")  # rejects none and HS256 before any key is looked at
    key = request.app.state.jwks.key(kid)
    if key is None:
        raise Unauthorized("unknown_kid")
    try:
        claims = jwt.decode(
            token,
            key,
            algorithms=["ES256"],
            audience=cfg.audience,
            issuer=cfg.issuer,
            leeway=LEEWAY,
            options={"require": ["exp", "sub", "iss", "aud"]},
        )
    except jwt.InvalidTokenError as e:
        raise Unauthorized(type(e).__name__) from None
    client_id, sub = claims.get("client_id"), claims["sub"]
    if not isinstance(client_id, str) or client_id not in cfg.client_ids:
        raise Unauthorized("client_id")
    if not isinstance(sub, str):
        raise Unauthorized("sub_type")
    if sub != cfg.owner_sub:
        log.info("owner check failed")
        raise ApiError(403, "forbidden", "This account is not the owner.")
    request.state.sub = sub


class OwnerRoute(APIRoute):
    """Runs auth, then the 415 and 413 rules, before FastAPI reads or parses the body."""

    def get_route_handler(self) -> Callable[[Request], Awaitable[Response]]:
        original = super().get_route_handler()

        async def handler(request: Request) -> Response:
            await run_in_threadpool(require_owner, request)
            check_request_rules(request)
            return await original(request)

        return handler


def owner_router() -> APIRouter:
    """Every route on it needs the owner."""
    return APIRouter(route_class=OwnerRoute)
