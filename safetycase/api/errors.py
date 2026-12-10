"""Uniform error bodies (contracts/api.md) and the request rules of FR-060."""
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from starlette.exceptions import HTTPException

log = logging.getLogger("safetycase.api.errors")
MAX_BODY = 16 * 1024
UNAUTHORIZED_BODY = b'{"error":"unauthorized"}'  # identical for every auth failure, whichever check failed


class ApiError(HTTPException):
    """An HTTPException, so FastAPI re-raises it untouched if it fires while it is reading the body."""

    def __init__(self, status: int, code: str, message: str, fields: dict | None = None):
        super().__init__(status_code=status, detail=message)
        self.code, self.message, self.fields = code, message, fields


class Unauthorized(Exception):
    """reason is for the server log only; it never reaches the response."""

    def __init__(self, reason: str):
        self.reason = reason


def error_response(
    status: int, code: str, message: str, fields: dict | None = None, headers: dict | None = None
) -> JSONResponse:
    error = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return JSONResponse({"error": error}, status_code=status, headers=headers)


def install(app: FastAPI) -> None:
    @app.exception_handler(Unauthorized)
    async def _unauthorized(request: Request, exc: Unauthorized):
        log.info("auth rejected: %s %s: %s", request.method, request.url.path, exc.reason)
        return Response(
            UNAUTHORIZED_BODY, status_code=401, media_type="application/json", headers={"WWW-Authenticate": "Bearer"}
        )

    @app.exception_handler(ApiError)
    async def _api_error(request: Request, exc: ApiError):
        return error_response(exc.status_code, exc.code, exc.message, exc.fields)

    @app.exception_handler(HTTPException)
    async def _http_error(request: Request, exc: HTTPException):
        code = {404: "not_found", 405: "method_not_allowed"}.get(exc.status_code, "http_error")
        return error_response(exc.status_code, code, str(exc.detail), headers=exc.headers)

    @app.exception_handler(RequestValidationError)
    async def _invalid(request: Request, exc: RequestValidationError):
        fields = {".".join(str(p) for p in e["loc"][1:]) or str(e["loc"][0]): e["msg"] for e in exc.errors()}
        return error_response(422, "validation_error", "Request validation failed.", fields)


def _too_big() -> ApiError:
    return ApiError(413, "payload_too_large", "Request body exceeds 16 KB.")


def check_request_rules(request: Request) -> None:
    """FR-060, run after auth and before the body is read: 415 unless application/json, 413 on a declared size."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return
    media_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if media_type != "application/json":
        raise ApiError(415, "unsupported_media_type", "Content-Type must be application/json.")
    declared = request.headers.get("content-length", "")
    if declared.isdigit() and int(declared) > MAX_BODY:
        raise _too_big()


class BodyLimit:
    """Pure ASGI: counts the bytes actually received, so chunked uploads and a lying Content-Length hit 413 too.

    It never reads anything itself; the limit trips only when a handler reads the body, which happens after auth.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        total = 0

        async def counted():
            nonlocal total
            message = await receive()
            if message["type"] == "http.request":
                total += len(message.get("body", b""))
                if total > MAX_BODY:
                    raise _too_big()
            return message

        await self.app(scope, counted, send)
