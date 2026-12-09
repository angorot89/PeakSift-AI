import logging
from collections.abc import Awaitable, Callable
from typing import Any

from fastapi import FastAPI, Request, Response
from fastapi.exception_handlers import http_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.i18n import tr, translate
from app.services.storage import StorageUnavailable

logger = logging.getLogger(__name__)

# Pydantic's prefix for a ValueError raised by one of our validators (kept: clients strip it).
_VALUE_ERROR = "Value error, "


def _translated_msg(msg: str) -> str:
    """Our own validator messages in the request's language (pydantic's own stay as they are)."""
    if msg.startswith(_VALUE_ERROR):
        return _VALUE_ERROR + translate(msg.removeprefix(_VALUE_ERROR))
    return translate(msg)


def _public_error(error: dict[str, Any]) -> dict[str, Any]:
    """Keep what a client needs to show a message; drop the echoed input and context."""
    return {"type": error["type"], "loc": list(error["loc"]), "msg": _translated_msg(error["msg"])}


def _translated_detail(detail: Any) -> Any:
    """A string detail (or the ``msg`` of each item of a list detail) in the request's language."""
    if isinstance(detail, str):
        return translate(detail)
    if isinstance(detail, list):
        return [
            {**item, "msg": _translated_msg(item["msg"])}
            if isinstance(item, dict) and isinstance(item.get("msg"), str)
            else item
            for item in detail
        ]
    return detail


def register_error_handlers(app: FastAPI) -> None:
    @app.middleware("http")
    async def unexpected_error_to_json(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        # Must be registered before CORSMiddleware so this response still passes
        # through it: an exception that escapes to Starlette's outermost handler
        # gets no CORS headers, and browsers then report a network error instead
        # of a 500 the frontend can show.
        try:
            return await call_next(request)
        except Exception:
            logger.exception("Unhandled error on %s %s", request.method, request.url.path)
            return JSONResponse(status_code=500, content={"detail": tr("Internal server error")})

    @app.exception_handler(StarletteHTTPException)
    async def translated_http_exception(request: Request, exc: StarletteHTTPException) -> Response:
        # FastAPI's own handler (status, headers, {"detail": ...}) with the detail translated,
        # into a new exception: the raised one may be reused and must keep its English.
        translated = StarletteHTTPException(
            exc.status_code, detail=_translated_detail(exc.detail), headers=exc.headers
        )
        return await http_exception_handler(request, translated)

    @app.exception_handler(StorageUnavailable)
    async def storage_unavailable_handler(request: Request, _: StorageUnavailable) -> JSONResponse:
        # Media storage is down or misconfigured: a temporary condition, not a missing file.
        logger.error("Media storage unavailable on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=503, content={"detail": tr("Media storage is temporarily unavailable")}
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        # FastAPI's default 422 body includes `input`, which would send a rejected
        # password (or any other submitted value) back over the wire.
        return JSONResponse(
            status_code=422,
            content={"detail": [_public_error(error) for error in exc.errors()]},
        )
