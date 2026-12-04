"""Эндпоинты регистрации, входа, обновления сессии (httpOnly cookie) и выхода."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.core.audit import record_audit_event
from app.database import get_db
from app.errors import AppError
from app.models import User, UserRole, utc_now
from app.schemas import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    RegisterRequest,
    UserPublic,
)
from app.security import (
    REFRESH_COOKIE_NAME,
    clear_refresh_cookie,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    require_permission,
    set_refresh_cookie,
    verify_cookie_csrf,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger("privacy_cloud.auth")


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Регистрация нового пользователя",
)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Создаёт учётную запись пользователя с ролью user, выдаёт access JWT и refresh cookie."""
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="EMAIL_ALREADY_EXISTS",
            message="Пользователь с таким email уже зарегистрирован.",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=UserRole.USER.value,
        is_active=True,
    )
    try:
        db.add(user)
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="EMAIL_ALREADY_EXISTS",
            message="Пользователь с таким email уже зарегистрирован.",
        ) from exc

    access_token, expires_in = create_access_token(
        user.id,
        user.role,
        user.token_version,
    )
    refresh_token, refresh_max_age = create_refresh_token(user.id, user.token_version)
    set_refresh_cookie(response, request, refresh_token, refresh_max_age)

    logger.info("Зарегистрирован новый пользователь user_id=%s", user.id)
    return AuthResponse(
        access_token=access_token,
        expires_in=expires_in,
        user=UserPublic.model_validate(user),
    )


@router.post(
    "/login",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    summary="Вход в систему и выпуск JWT + httpOnly refresh cookie",
)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Проверяет email, пароль, статус блокировки и выдаёт access/refresh токены."""
    settings = get_settings()
    now = utc_now()
    user = db.scalar(select(User).where(User.email == payload.email))

    if user is None:
        logger.warning("Неудачная попытка входа: учётная запись не найдена")
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_CREDENTIALS",
            message="Неверный email или пароль.",
        )

    if not user.is_active:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="ACCOUNT_DISABLED",
            message="Учётная запись заблокирована администратором.",
        )

    if user.locked_until is not None:
        locked_until_utc = _as_utc(user.locked_until)
        if locked_until_utc > now:
            retry_seconds = max(1, int((locked_until_utc - now).total_seconds()))
            retry_minutes = max(1, (retry_seconds + 59) // 60)
            raise AppError(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                code="ACCOUNT_LOCKED",
                message=(
                    f"Слишком много неудачных попыток входа. Повторите через {retry_minutes} мин."
                ),
                details=[{"field": "retry_after_seconds", "value": retry_seconds}],
            )
        user.locked_until = None
        user.failed_login_attempts = 0

    if not verify_password(payload.password, user.password_hash):
        user.failed_login_attempts += 1
        remaining = settings.max_failed_login_attempts - user.failed_login_attempts
        if remaining <= 0:
            user.locked_until = now + timedelta(minutes=settings.login_lockout_minutes)
            db.commit()
            logger.warning(
                "Учётная запись user_id=%s временно заблокирована после серии ошибок входа",
                user.id,
            )
            raise AppError(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                code="ACCOUNT_LOCKED",
                message=(
                    f"Превышено число попыток входа. Повторите через {settings.login_lockout_minutes} мин."
                ),
                details=[
                    {
                        "field": "retry_after_seconds",
                        "value": settings.login_lockout_minutes * 60,
                    }
                ],
            )

        db.commit()
        logger.warning("Неудачная попытка входа для user_id=%s", user.id)
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_CREDENTIALS",
            message=f"Неверный email или пароль. Осталось попыток: {remaining}.",
        )

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    db.commit()
    db.refresh(user)

    access_token, expires_in = create_access_token(
        user.id,
        user.role,
        user.token_version,
    )
    refresh_token, refresh_max_age = create_refresh_token(user.id, user.token_version)
    set_refresh_cookie(response, request, refresh_token, refresh_max_age)

    logger.info("Выполнен вход пользователя user_id=%s", user.id)
    return AuthResponse(
        access_token=access_token,
        expires_in=expires_in,
        user=UserPublic.model_validate(user),
    )


@router.post(
    "/refresh",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    summary="Обновление access JWT по httpOnly refresh cookie",
)
def refresh_session(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Выдаёт новый access-токен по действующему refresh_token в cookie."""
    verify_cookie_csrf(request)
    raw_cookie = request.cookies.get(REFRESH_COOKIE_NAME)
    if not raw_cookie:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="NO_REFRESH_TOKEN",
            message="Сессия отсутствует или истекла.",
        )

    payload = decode_token(raw_cookie, expected_type="refresh")
    try:
        user_id = int(str(payload.get("sub")))
    except (TypeError, ValueError) as exc:
        clear_refresh_cookie(response, request)
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_TOKEN",
            message="Некорректный refresh-токен.",
        ) from exc

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        clear_refresh_cookie(response, request)
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="UNAUTHORIZED",
            message="Учётная запись недоступна.",
        )

    if int(payload.get("tv", 0)) != user.token_version:
        clear_refresh_cookie(response, request)
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="TOKEN_REVOKED",
            message="Сессия завершена. Войдите снова.",
        )

    access_token, expires_in = create_access_token(
        user.id,
        user.role,
        user.token_version,
    )
    new_refresh, refresh_max_age = create_refresh_token(user.id, user.token_version)
    set_refresh_cookie(response, request, new_refresh, refresh_max_age)

    return AuthResponse(
        access_token=access_token,
        expires_in=expires_in,
        user=UserPublic.model_validate(user),
    )


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Выход из системы и отзыв refresh-токена",
)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> Response:
    """Очищает httpOnly refresh cookie и увеличивает token_version пользователя."""
    raw_cookie = request.cookies.get(REFRESH_COOKIE_NAME)
    if raw_cookie:
        try:
            payload = decode_token(raw_cookie, expected_type="refresh")
            user_id = int(str(payload.get("sub")))
            user = db.get(User, user_id)
            if user is not None:
                user.token_version += 1
                db.commit()
        except (AppError, ValueError, TypeError):
            db.rollback()

    clear_refresh_cookie(response, request)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/change-password",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    summary="Смена собственного пароля с обновлением сессии",
)
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    response: Response,
    current_user: User = Depends(require_permission("profile:change_password")),
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Проверяет текущий пароль, сохраняет новый, отзывает старые токены и выдаёт свежую сессию."""
    if not verify_password(payload.current_password, current_user.password_hash):
        record_audit_event(
            db,
            action="auth.change_password",
            actor=current_user,
            target_user_id=current_user.id,
            target_label=current_user.email,
            details={"reason": "invalid_current_password"},
            result="denied",
            request=request,
        )
        db.commit()
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_CURRENT_PASSWORD",
            message="Текущий пароль указан неверно.",
        )

    if verify_password(payload.new_password, current_user.password_hash):
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="PASSWORD_UNCHANGED",
            message="Новый пароль должен отличаться от текущего.",
        )

    current_user.password_hash = hash_password(payload.new_password)
    current_user.token_version += 1
    record_audit_event(
        db,
        action="auth.change_password",
        actor=current_user,
        target_user_id=current_user.id,
        target_label=current_user.email,
        details={"sessions_rotated": True},
        result="success",
        request=request,
    )
    db.commit()
    db.refresh(current_user)

    access_token, expires_in = create_access_token(
        current_user.id,
        current_user.role,
        current_user.token_version,
    )
    refresh_token, refresh_max_age = create_refresh_token(
        current_user.id,
        current_user.token_version,
    )
    set_refresh_cookie(response, request, refresh_token, refresh_max_age)

    logger.info("Пользователь user_id=%s сменил пароль", current_user.id)
    return AuthResponse(
        access_token=access_token,
        expires_in=expires_in,
        user=UserPublic.model_validate(current_user),
    )
