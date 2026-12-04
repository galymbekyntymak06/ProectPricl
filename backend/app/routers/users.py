"""Эндпоинты управления собственным профилем и полного удаления данных (/me)."""

from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy import delete
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.audit import record_audit_event
from app.database import get_db
from app.errors import AppError
from app.models import QuizResult, Report, User
from app.schemas import ProfileUpdateRequest, UserPublic
from app.security import clear_refresh_cookie, require_permission

router = APIRouter(tags=["me"])
logger = logging.getLogger("privacy_cloud.users")


@router.get(
    "/me",
    response_model=UserPublic,
    status_code=status.HTTP_200_OK,
    summary="Профиль и права текущего пользователя",
)
def read_me(
    current_user: User = Depends(require_permission("profile:read")),
) -> UserPublic:
    """Возвращает профиль и список permissions текущего пользователя согласно роли в БД."""
    return UserPublic.model_validate(current_user)


@router.patch(
    "/me",
    response_model=UserPublic,
    status_code=status.HTTP_200_OK,
    summary="Обновить отображаемое имя в собственном профиле",
)
def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(require_permission("profile:read")),
    db: Session = Depends(get_db),
) -> UserPublic:
    """Обновляет display_name текущего пользователя."""
    current_user.display_name = payload.display_name
    db.commit()
    db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.delete(
    "/me",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Полное удаление учётной записи и всех сохранённых данных",
)
def delete_me(
    request: Request,
    response: Response,
    current_user: User = Depends(require_permission("results:delete_own")),
    db: Session = Depends(get_db),
) -> Response:
    """Безвозвратно удаляет все отчёты, результаты квеста и учётную запись пользователя."""
    user_id = current_user.id
    user_role = current_user.role
    try:
        record_audit_event(
            db,
            action="user.delete_own",
            actor_email=f"deleted-user#{user_id}",
            actor_role=user_role,
            target_user_id=user_id,
            target_label=f"user#{user_id}",
            details={"self_service_gdpr_erasure": True},
            result="success",
            request=request,
        )
        db.execute(delete(Report).where(Report.user_id == user_id))
        db.execute(delete(QuizResult).where(QuizResult.user_id == user_id))
        db.execute(delete(User).where(User.id == user_id))
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise AppError(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            code="ACCOUNT_DELETE_FAILED",
            message="Не удалось удалить данные пользователя.",
        ) from exc

    clear_refresh_cookie(response, request)
    logger.info("Удалены все облачные данные пользователя user_id=%s", user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
