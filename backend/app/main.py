"""Точка входа FastAPI для опционального облачного сервиса проекта «Цифровой след»."""

from __future__ import annotations

import logging
import time
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app.config import get_settings  # noqa: E402
from app.database import init_db  # noqa: E402
from app.errors import register_exception_handlers  # noqa: E402
from app.logging_config import configure_logging  # noqa: E402
from app.routers import admin, auth, results, tools_admin, users  # noqa: E402


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Инициализирует логирование и таблицы БД при запуске приложения."""
    settings = get_settings()
    configure_logging(settings.log_level)
    init_db()
    yield


def create_app() -> FastAPI:
    """Фабрика экземпляра FastAPI со всеми middleware и маршрутами."""
    settings = get_settings()
    configure_logging(settings.log_level)

    application = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description="Опциональное облачное хранилище результатов квеста и отчётов приватности.",
        lifespan=lifespan,
    )

    register_exception_handlers(application)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Requested-With"],
    )

    logger = logging.getLogger("privacy_cloud.http")

    @application.middleware("http")
    async def safe_access_log_and_headers(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        started_at = time.perf_counter()
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - started_at) * 1000, 2)

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        if request.url.path != "/health":
            response.headers.setdefault("Cache-Control", "no-store")

        logger.info(
            "%s %s -> %s (%.2f ms)",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response

    @application.get("/health", tags=["system"], summary="Проверка состояния сервера")
    def healthcheck() -> dict[str, str]:
        return {"status": "ok", "service": "digital-trace-cloud"}

    application.include_router(auth.router)
    application.include_router(results.router)
    application.include_router(users.router)
    application.include_router(admin.router)
    application.include_router(tools_admin.router)

    return application


app = create_app()
