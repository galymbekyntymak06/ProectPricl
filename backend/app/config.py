"""Конфигурация бэкенда из переменных окружения."""

from __future__ import annotations

import os
import secrets
from dataclasses import dataclass
from functools import lru_cache


@dataclass(frozen=True)
class Settings:
    """Настройки приложения, загружаемые из окружения."""

    app_name: str
    database_url: str
    cors_origins: tuple[str, ...]
    jwt_secret_key: str
    jwt_algorithm: str
    jwt_expire_minutes: int
    jwt_refresh_expire_days: int
    max_failed_login_attempts: int
    login_lockout_minutes: int
    log_level: str


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Возвращает кешированный экземпляр настроек.

    Если JWT_SECRET_KEY не задан в окружении, создаётся криптостойкий
    временный ключ в оперативной памяти (без жёстко зашитого секрета в коде).
    """
    raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    )
    origin_list = [
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip() and origin.strip() != "*"
    ]
    app_url = os.getenv("APP_URL", "").strip().rstrip("/")
    if app_url and app_url != "*" and app_url not in origin_list:
        origin_list.append(app_url)
    origins = tuple(origin_list)

    secret = os.getenv("JWT_SECRET_KEY", "").strip()
    if not secret:
        secret = secrets.token_urlsafe(32)

    raw_expire = os.getenv("JWT_EXPIRE_MINUTES", "15").strip()
    try:
        expire_minutes = max(5, min(int(raw_expire), 1440))
    except ValueError:
        expire_minutes = 15

    raw_refresh = os.getenv("JWT_REFRESH_EXPIRE_DAYS", "7").strip()
    try:
        refresh_days = max(1, min(int(raw_refresh), 30))
    except ValueError:
        refresh_days = 7

    return Settings(
        app_name="Digital Trace Cloud API",
        database_url=os.getenv("DATABASE_URL", "sqlite:///./privacy_cloud.db"),
        cors_origins=origins or ("http://localhost:3000",),
        jwt_secret_key=secret,
        jwt_algorithm="HS256",
        jwt_expire_minutes=expire_minutes,
        jwt_refresh_expire_days=refresh_days,
        max_failed_login_attempts=5,
        login_lockout_minutes=15,
        log_level=os.getenv("LOG_LEVEL", "INFO").upper(),
    )
