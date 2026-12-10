"""Owner authentication (ADR 0012, 0017): ES256 JWT against the Papyrus JWKS, owner means sub == OWNER_SUB.

Fail closed: any doubt is a 401 (identical body), no key is a 503. Tokens are never logged.
"""
import json
import logging
import threading
import time
from collections.abc import Callable

import httpx
import jwt
from fastapi import APIRouter, Depends, Request

from . import config
from .errors import ApiError, Unauthorized, json_post_guard

log = logging.getLogger("safetycase.api.auth")
JWKS_TTL = 600  # seconds, FR-055
LEEWAY = 60  # seconds on exp and nbf, FR-035


class AuthUnavailable(ApiError):
    def __init__(self):
        super().__init__(503, "auth_unavailable", "Authentication is temporarily unavailable.")


def http_fetch_jwks() -> dict:
    r = httpx.get(config.load().jwks_url, timeout=5.0)
    r.raise_for_status()
    return r.json()


class JwksCache:
    def __init__(self, fetch: Callable[[], dict] = http_fetch_jwks, clock: Callable[[], float] = time.monotonic):
        self._fetch, self._clock = fetch, clock
        self._keys: dict | None = None
        self._fetched_at = 0.0
        self._lock = threading.Lock()

    def key(self, kid: str):
        """The key for kid; None if the JWKS is fresh and has no such key; AuthUnavailable if that cannot be known."""
        with self._lock:
            refreshed = True
            if self._keys is None or self._clock() - self._fetched_at >= JWKS_TTL:
                try:
                    keys = {
                        k["kid"]: jwt.algorithms.ECAlgorithm.from_jwk(json.dumps(k))
                        for k in self._fetch()["keys"]
                        if k.get("kty") == "EC"
                    }
                    if not keys:
                        raise ValueError("no EC keys")
                    self._keys, self._fetched_at = keys, self._clock()
                except Exception as e:  # any failure, including a malformed JWKS, means the refresh cannot be trusted
                    log.warning("jwks refresh failed: %s", type(e).__name__)
                    refreshed = False
            if self._keys is None:
                raise AuthUnavailable
            key = self._keys.get(kid)
            if key is None and not refreshed:
                raise AuthUnavailable  # a stale cache cannot say the key is unknown
            return key  # ponytail: a stale key keeps verifying while refresh fails; add a hard max age if that matters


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
    if claims.get("client_id") not in cfg.client_ids:
        raise Unauthorized("client_id")
    if claims["sub"] != cfg.owner_sub:
        log.info("owner check failed")
        raise ApiError(403, "forbidden", "This account is not the owner.")
    request.state.sub = claims["sub"]


def owner_router() -> APIRouter:
    """Every route on it needs the owner; POSTs also get the 415 and 413 guards (auth runs first)."""
    return APIRouter(dependencies=[Depends(require_owner), Depends(json_post_guard)])
