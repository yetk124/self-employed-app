"""API 에러 응답. 모든 에러를 {"error": {"code", "message"}} 형식으로 내려준다."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

HTTP_ERROR_CODES = {
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    405: "METHOD_NOT_ALLOWED",
}


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def bad_request(message: str) -> ApiError:
    return ApiError(400, "BAD_REQUEST", message)


def not_found(what: str = "데이터") -> ApiError:
    return ApiError(404, "NOT_FOUND", f"{what}를 찾을 수 없어요.")


def _error_response(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message}}, status_code=status)


async def _handle_api_error(_: Request, exc: ApiError) -> JSONResponse:
    return _error_response(exc.status, exc.code, exc.message)


async def _handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    errors = exc.errors()
    location = errors[0].get("loc", []) if errors else []
    field = ".".join(str(part) for part in location[1:])
    return _error_response(422, "VALIDATION_ERROR", f"입력값을 확인해 주세요. ({field})")


async def _handle_http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    return _error_response(exc.status_code, HTTP_ERROR_CODES.get(exc.status_code, "ERROR"), str(exc.detail))


async def _handle_unexpected_error(_: Request, _exc: Exception) -> JSONResponse:
    return _error_response(500, "SERVER_ERROR", "잠시 후 다시 시도해 주세요.")


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ApiError, _handle_api_error)
    app.add_exception_handler(RequestValidationError, _handle_validation_error)
    app.add_exception_handler(StarletteHTTPException, _handle_http_error)
    app.add_exception_handler(Exception, _handle_unexpected_error)
