"""Owner API (contracts/api.md). Owner routes hang off auth.owner_router(); /v1/healthz is public.

Run with `uvicorn --factory safetycase.api.app:create_app`.
"""
import time
from collections.abc import Callable

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import config, errors
from .auth import JwksCache, http_fetch_jwks


def create_app(
    fetch_jwks: Callable[[], dict] = http_fetch_jwks, clock: Callable[[], float] = time.monotonic
) -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    app.state.jwks = JwksCache(fetch_jwks, clock)
    errors.install(app)
    try:
        s = config.load()
    except config.ConfigMissing:
        s = None  # auth itself fails closed with 503; CORS simply allows no origin
    app.add_middleware(errors.BodyLimit)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[s.site_origin] if s and s.site_origin else [],
        allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?" if s and s.dev else None,
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.get("/v1/healthz")
    def healthz():
        return {"ok": True}

    return app
