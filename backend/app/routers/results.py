"""Эндпоинты управления сохранёнными результатами квеста и отчётами приватности."""

from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, Path, Response, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.errors import AppError
from app.models import QuizResult, Report, User
from app.schemas import (
    QuizResultOut,
    ResultCreateRequest,
    ResultOut,
    ResultsListResponse,
    ResultUpdateRequest,
)
from app.security import require_permission

router = APIRouter(prefix="/results", tags=["results"])
logger = logging.getLogger("privacy_cloud.results")


def _serialize_result(report: Report) -> ResultOut:
    quiz_out = (
        QuizResultOut.model_validate(report.quiz_result)
        if report.quiz_result is not None
        else None
    )
    return ResultOut(
        id=report.id,
        user_id=report.user_id,
        privacy_index=report.privacy_index,
        details=report.details or {},
        quiz_result=quiz_out,
        created_at=report.created_at,
    )


def _get_owned_report(
    db: Session,
    result_id: int,
    current_user: User,
) -> Report:
    stmt = (
        select(Report)
        .options(selectinload(Report.quiz_result))
        .where(Report.id == result_id)
    )
    report = db.scalar(stmt)
    if report is None:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            code="RESULT_NOT_FOUND",
            message="Запись с указанным идентификатором не найдена.",
        )
    if report.user_id != current_user.id:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="FORBIDDEN",
            message="У вас нет доступа к чужому отчёту приватности.",
        )
    return report


@router.get(
    "",
    response_model=ResultsListResponse,
    status_code=status.HTTP_200_OK,
    summary="Получить историю результатов текущего пользователя",
)
def list_results(
    current_user: User = Depends(require_permission("results:read_own")),
    db: Session = Depends(get_db),
) -> ResultsListResponse:
    """Возвращает сохранённые отчёты и результаты квеста текущего пользователя."""
    reports = list(
        db.scalars(
            select(Report)
            .options(selectinload(Report.quiz_result))
            .where(Report.user_id == current_user.id)
            .order_by(Report.created_at.desc(), Report.id.desc())
        )
    )
    quiz_rows = list(
        db.scalars(
            select(QuizResult)
            .where(QuizResult.user_id == current_user.id)
            .order_by(QuizResult.created_at.desc(), QuizResult.id.desc())
        )
    )
    return ResultsListResponse(
        items=[_serialize_result(item) for item in reports],
        total=len(reports),
        quiz_results=[QuizResultOut.model_validate(q) for q in quiz_rows],
    )


@router.post(
    "",
    response_model=ResultOut,
    status_code=status.HTTP_201_CREATED,
    summary="Сохранить новый отчёт приватности и результат квеста",
)
def create_result(
    payload: ResultCreateRequest,
    current_user: User = Depends(require_permission("results:write_own")),
    db: Session = Depends(get_db),
) -> ResultOut:
    """Атомарно сохраняет отчёт и опциональный результат квеста для текущего пользователя."""
    try:
        quiz_row: QuizResult | None = None
        if payload.score is not None and payload.level is not None:
            quiz_row = QuizResult(
                user_id=current_user.id,
                score=payload.score,
                level=payload.level,
            )
            db.add(quiz_row)
            db.flush()

        computed_index = payload.privacy_index
        if computed_index is None and payload.score is not None:
            computed_index = max(0, min(100, round((payload.score / 20) * 100)))

        report = Report(
            user_id=current_user.id,
            quiz_result_id=quiz_row.id if quiz_row is not None else None,
            privacy_index=computed_index if computed_index is not None else 0,
            details=payload.details,
        )
        db.add(report)
        db.commit()
        db.refresh(report)
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Ошибка сохранения результата для user_id=%s", current_user.id)
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="SAVE_FAILED",
            message="Не удалось сохранить данные из-за нарушения ограничений целостности.",
        ) from exc

    saved = _get_owned_report(db, report.id, current_user)
    logger.info("Сохранён отчёт report_id=%s для user_id=%s", saved.id, current_user.id)
    return _serialize_result(saved)


@router.get(
    "/{result_id}",
    response_model=ResultOut,
    status_code=status.HTTP_200_OK,
    summary="Получить сохранённый отчёт по ID",
)
def get_result(
    result_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission("results:read_own")),
    db: Session = Depends(get_db),
) -> ResultOut:
    """Возвращает конкретный отчёт, принадлежащий текущему пользователю."""
    report = _get_owned_report(db, result_id, current_user)
    return _serialize_result(report)


@router.put(
    "/{result_id}",
    response_model=ResultOut,
    status_code=status.HTTP_200_OK,
    summary="Обновить сохранённый отчёт по ID",
)
def update_result(
    payload: ResultUpdateRequest,
    result_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission("results:write_own")),
    db: Session = Depends(get_db),
) -> ResultOut:
    """Обновляет поля отчёта и связанного результата квеста в одной транзакции."""
    report = _get_owned_report(db, result_id, current_user)

    try:
        if payload.privacy_index is not None:
            report.privacy_index = payload.privacy_index
        if payload.details is not None:
            report.details = payload.details
        if payload.score is not None and payload.level is not None:
            if report.quiz_result is not None:
                report.quiz_result.score = payload.score
                report.quiz_result.level = payload.level
            else:
                new_quiz = QuizResult(
                    user_id=current_user.id,
                    score=payload.score,
                    level=payload.level,
                )
                db.add(new_quiz)
                db.flush()
                report.quiz_result_id = new_quiz.id

        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("Ошибка обновления отчёта report_id=%s", result_id)
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="UPDATE_FAILED",
            message="Не удалось обновить запись из-за ошибки целостности данных.",
        ) from exc

    updated = _get_owned_report(db, report.id, current_user)
    return _serialize_result(updated)


@router.delete(
    "/{result_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить сохранённый отчёт по ID",
)
def delete_result(
    result_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission("results:delete_own")),
    db: Session = Depends(get_db),
) -> Response:
    """Удаляет отчёт (и связанный с ним результат квеста) из базы данных."""
    report = _get_owned_report(db, result_id, current_user)
    linked_quiz = report.quiz_result

    try:
        db.delete(report)
        if linked_quiz is not None:
            db.delete(linked_quiz)
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="DELETE_FAILED",
            message="Не удалось удалить запись.",
        ) from exc

    logger.info("Удалён отчёт report_id=%s пользователем user_id=%s", result_id, current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
