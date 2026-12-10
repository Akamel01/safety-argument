"""Owner API settings, read from the environment on each use. No default holds a real value (ADR 0012)."""
import os
from dataclasses import dataclass


class ConfigMissing(Exception):
    """A required setting is absent; auth fails closed (503) rather than guess."""


@dataclass(frozen=True)
class Settings:
    owner_sub: str
    issuer: str
    audience: str
    client_ids: frozenset[str]
    jwks_url: str
    site_origin: str | None
    dev: bool


def load() -> Settings:
    env = os.environ
    owner_sub, issuer, audience = env.get("OWNER_SUB"), env.get("AUTH_ISSUER"), env.get("AUTH_AUDIENCE")
    client_ids = frozenset(c.strip() for c in env.get("AUTH_CLIENT_IDS", "").split(",") if c.strip())
    if not (owner_sub and issuer and audience and client_ids):
        raise ConfigMissing("OWNER_SUB, AUTH_ISSUER, AUTH_AUDIENCE and AUTH_CLIENT_IDS must be set")
    dev = env.get("API_ENV") == "dev"
    jwks_url = env.get("AUTH_JWKS_URL") or issuer.rstrip("/") + "/.well-known/jwks.json"
    if not (dev or jwks_url.startswith("https://")):
        raise ConfigMissing("the JWKS URL must be https (plain http only with API_ENV=dev)")
    return Settings(
        owner_sub=owner_sub,
        issuer=issuer,
        audience=audience,
        client_ids=client_ids,
        jwks_url=jwks_url,
        site_origin=env.get("SITE_ORIGIN") or None,
        dev=dev,
    )
