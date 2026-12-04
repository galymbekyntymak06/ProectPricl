"""Безопасность: хеширование паролей bcrypt, access/refresh JWT и RBAC-зависимости."""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta, timezone
from ipaddress import ip_address
from typing import Any

import bcrypt
import jwt
from fastapi import Depends, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.permissions import Role, has_permission
from app.database import get_db
from app.errors import AppError
from app.models import User

REFRESH_COOKIE_NAME = "refresh_token"
_bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(plain_password: str) -> str:
    """Хеширует пароль с использованием соли bcrypt (rounds=12)."""
    password_bytes = plain_password.encode("utf-8")
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Проверяет соответствие пароля сохранённому bcrypt-хешу."""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except ValueError:
        return False


def create_access_token(
    user_id: int,
    role: str,
    token_version: int = 1,
) -> tuple[str, int]:
    """Создаёт подписанный access JWT и возвращает (token, expires_in_seconds)."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires_delta = timedelta(minutes=settings.jwt_expire_minutes)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "role": role,
        "type": "access",
        "tv": token_version,
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
    }
    token = jwt.encode(
        payload,
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    return token, int(expires_delta.total_seconds())


def create_refresh_token(user_id: int, token_version: int = 1) -> tuple[str, int]:
    """Создаёт подписанный refresh JWT для httpOnly cookie."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires_delta = timedelta(days=settings.jwt_refresh_expire_days)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "type": "refresh",
        "tv": token_version,
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
    }
    token = jwt.encode(
        payload,
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    return token, int(expires_delta.total_seconds())


def decode_token(token: str, expected_type: str = "access") -> dict[str, Any]:
    """Проверяет подпись, срок действия и тип JWT-токена."""
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "type", "exp"]},
        )
        if payload.get("type") != expected_type:
            raise AppError(
                status_code=status.HTTP_401_UNAUTHORIZED,
                code="INVALID_TOKEN",
                message="Неверный тип токена авторизации.",
            )
        return dict(payload)
    except jwt.ExpiredSignatureError as exc:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="TOKEN_EXPIRED",
            message="Срок действия токена истёк. Войдите снова.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_TOKEN",
            message="Недействительный токен авторизации.",
        ) from exc


def decode_access_token(token: str) -> dict[str, Any]:
    """Проверяет access JWT-токен."""
    return decode_token(token, expected_type="access")


def _is_https_request(request: Request) -> bool:
    forwarded_proto = request.headers.get("x-forwarded-proto", "").lower()
    return request.url.scheme == "https" or forwarded_proto == "https"


def set_refresh_cookie(
    response: Response,
    request: Request,
    refresh_token: str,
    max_age: int,
) -> None:
    """Устанавливает httpOnly cookie с refresh-токеном."""
    is_https = _is_https_request(request)
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=max_age,
        httponly=True,
        samesite="none" if is_https else "lax",
        secure=is_https,
        path="/",
    )


def clear_refresh_cookie(response: Response, request: Request) -> None:
    """Удаляет httpOnly cookie с refresh-токеном."""
    is_https = _is_https_request(request)
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        httponly=True,
        samesite="none" if is_https else "lax",
        secure=is_https,
        path="/",
    )


def verify_cookie_csrf(request: Request) -> None:
    """Проверяет Origin (CORS или same-origin proxy) либо X-Requested-With."""
    settings = get_settings()
    origin = request.headers.get("origin")
    if origin:
        normalized = origin.strip().rstrip("/")
        if normalized in settings.cors_origins:
            return

        # Разрешаем same-origin запросы через прокси (например, HTTPS preview iframe)
        req_host = (
            request.headers.get("x-forwarded-host") or request.headers.get("host") or ""
        ).strip().lower()
        if req_host and normalized.lower() in {f"https://{req_host}", f"http://{req_host}"}:
            return

        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="CSRF_FORBIDDEN",
            message="Запрос отклонён политикой безопасности источника.",
        )

    if request.headers.get("x-requested-with") != "XMLHttpRequest":
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="CSRF_FORBIDDEN",
            message="Отсутствует заголовок подтверждения запроса.",
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Извлекает текущего пользователя по Bearer JWT или возвращает 401/403."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="UNAUTHORIZED",
            message="Требуется авторизация с Bearer-токеном.",
        )

    payload = decode_access_token(credentials.credentials)
    raw_sub = payload.get("sub")
    try:
        user_id = int(str(raw_sub))
    except (TypeError, ValueError) as exc:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_TOKEN",
            message="Некорректный идентификатор пользователя в токене.",
        ) from exc

    user = db.get(User, user_id)
    if user is None:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="UNAUTHORIZED",
            message="Учётная запись не найдена или была удалена.",
        )

    if not user.is_active:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="ACCOUNT_DISABLED",
            message="Учётная запись заблокирована.",
        )

    if payload.get("tv") is not None and int(payload["tv"]) != user.token_version:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="TOKEN_REVOKED",
            message="Сессия завершена. Войдите снова.",
        )

    token_role = payload.get("role")
    if token_role is not None and token_role != user.role:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="TOKEN_REVOKED",
            message="Права учётной записи изменились. Войдите снова.",
        )

    return user


def require_permission(permission: str) -> Callable[..., User]:
    """Фабрика FastAPI-зависимостей: проверяет право по роли пользователя из БД."""

    def _permission_dependency(
        current_user: User = Depends(get_current_user),
    ) -> User:
        if not has_permission(current_user.role, permission):
            raise AppError(
                status_code=status.HTTP_403_FORBIDDEN,
                code="FORBIDDEN",
                message=f"Недостаточно прав для выполнения действия ({permission}).",
            )
        return current_user

    return _permission_dependency


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Проверяет права администратора (обратная совместимость)."""
    if current_user.role != Role.ADMIN.value:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="FORBIDDEN",
            message="Доступ разрешён только администратору.",
        )
    return current_user


def truncate_ip(raw_ip: str | None) -> str:
    """Маскирует последний октет IPv4 или суффикс IPv6 для журнала аудита."""
    if not raw_ip:
        return "unknown"
    candidate = raw_ip.split(",")[0].strip()
    try:
        parsed = ip_address(candidate)
    except ValueError:
        return "unknown"

    if parsed.version == 4:
        octets = str(parsed).split(".")
        return f"{octets[0]}.{octets[1]}.{octets[2]}.0"
    hextets = parsed.exploded.split(":")
    return f"{':'.join(hextets[:4])}::"
