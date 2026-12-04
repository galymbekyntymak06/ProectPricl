"""Единый формат ошибок API без раскрытия внутренних деталей сервера."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("privacy_cloud")


class AppError(Exception):
    """Управляемая прикладная ошибка с явным HTTP-статусом и кодом."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details
        super().__init__(message)


def build_error_payload(
    code: str,
    message: str,
    details: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Формирует единую JSON-структуру ответа об ошибке."""
    error_body: dict[str, Any] = {
        "code": code,
        "message": message,
    }
    if details:
        error_body["details"] = details
    return {"error": error_body}


def register_exception_handlers(app: FastAPI) -> None:
    """Регистрирует глобальные обработчики ошибок FastAPI и Starlette."""

    @app.exception_handler(AppError)
    async def _handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=build_error_payload(exc.code, exc.message, exc.details),
        )

    @app.exception_handler(RequestValidationError)
    async def _handle_validation_error(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        sanitized_details: list[dict[str, Any]] = []
        for err in exc.errors():
            loc_parts = [str(part) for part in err.get("loc", ()) if part != "body"]
            field_path = ".".join(loc_parts) if loc_parts else "body"
            sanitized_details.append(
                {
                    "field": field_path,
                    "message": str(err.get("msg", "Некорректное значение")),
                }
            )

        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content=build_error_payload(
                code="VALIDATION_ERROR",
                message="Проверьте корректность переданных данных.",
                details=sanitized_details,
            ),
        )

    @app.exception_handler(StarletteHTTPException)
    async def _handle_http_error(
        _request: Request,
        exc: StarletteHTTPException,
    ) -> JSONResponse:
        code_map = {
            400: "BAD_REQUEST",
            401: "UNAUTHORIZED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            405: "METHOD_NOT_ALLOWED",
            409: "CONFLICT",
            429: "TOO_MANY_REQUESTS",
        }
        message_map = {
            400: "Некорректный запрос.",
            401: "Требуется авторизация.",
            403: "Недостаточно прав для выполнения действия.",
            404: "Запрошенный ресурс не найден.",
            405: "Метод не поддерживается.",
            409: "Конфликт состояния ресурса.",
            429: "Слишком много запросов. Попробуйте позже.",
        }
        error_code = code_map.get(exc.status_code, "HTTP_ERROR")
        detail_msg = exc.detail if isinstance(exc.detail, str) else message_map.get(
            exc.status_code,
            "Ошибка обработки запроса.",
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=build_error_payload(code=error_code, message=detail_msg),
        )

    @app.exception_handler(Exception)
    async def _handle_unexpected_error(
        request: Request,
        _exc: Exception,
    ) -> JSONResponse:
        logger.error("Непредвиденная ошибка на маршруте %s", request.url.path)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=build_error_payload(
                code="INTERNAL_ERROR",
                message="Внутренняя ошибка сервера. Попробуйте повторить запрос позже.",
            ),
        )
