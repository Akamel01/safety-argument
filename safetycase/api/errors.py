"""Uniform error bodies (contracts/api.md) and the POST guards of FR-060."""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from starlette.exceptions import HTTPException

MAX_BODY = 16 * 1024
UNAUTHORIZED_BODY = b'{"error":"unauthorized"}'  # identical for every auth failure, whichever check failed


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, fields: dict | None = None):
        self.status, self.code, self.message, self.fields = status, code, message, fields


class Unauthorized(Exception):
    """reason is for the server log only; it never reaches the response."""

    def __init__(self, reason: str):
        self.reason = reason


def error_response(status: int, code: str, message: str, fields: dict | None = None) -> JSONResponse:
    error = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return JSONResponse({"error": error}, status_code=status)


def install(app: FastAPI) -> None:
    @app.exception_handler(Unauthorized)
    async def _unauthorized(request: Request, exc: Unauthorized):
        return Response(
            UNAUTHORIZED_BODY, status_code=401, media_type="application/json", headers={"WWW-Authenticate": "Bearer"}
        )

    @app.exception_handler(ApiError)
    async def _api_error(request: Request, exc: ApiError):
        return error_response(exc.status, exc.code, exc.message, exc.fields)

    @app.exception_handler(HTTPException)
    async def _http_error(request: Request, exc: HTTPException):
        code = {404: "not_found", 405: "method_not_allowed"}.get(exc.status_code, "http_error")
        return error_response(exc.status_code, code, str(exc.detail))

    @app.exception_handler(RequestValidationError)
    async def _invalid(request: Request, exc: RequestValidationError):
        fields = {".".join(str(p) for p in e["loc"][1:]) or str(e["loc"][0]): e["msg"] for e in exc.errors()}
        return error_response(422, "validation_error", "Request validation failed.", fields)


async def json_post_guard(request: Request) -> None:
    """FR-060: POST must be application/json (415) and at most 16 KB (413); the body is read with a cap."""
    if request.method != "POST":
        return
    media_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if media_type != "application/json":
        raise ApiError(415, "unsupported_media_type", "Content-Type must be application/json.")
    too_big = ApiError(413, "payload_too_large", "Request body exceeds 16 KB.")
    declared = request.headers.get("content-length", "")
    if declared.isdigit() and int(declared) > MAX_BODY:
        raise too_big
    body = b""
    async for chunk in request.stream():  # chunked uploads carry no length, so count as we read
        body += chunk
        if len(body) > MAX_BODY:
            raise too_big
    request._body = body  # ponytail: Starlette's own cache slot, so the handler can still call request.body()
