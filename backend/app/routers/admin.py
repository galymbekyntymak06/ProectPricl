"""Административный роутер для просмотра обезличенной статистики."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import QuizResult, Report, User
from app.schemas import AdminStatsResponse
from app.security import require_permission

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get(
    "/stats",
    response_model=AdminStatsResponse,
    status_code=status.HTTP_200_OK,
    summary="Обезличенная сводная статистика (требуется stats:read)",
)
def get_admin_stats(
    _admin_user: User = Depends(require_permission("stats:read")),
    db: Session = Depends(get_db),
) -> AdminStatsResponse:
    """Возвращает агрегированную статистику без email и персональных данных."""
    total_users = db.scalar(select(func.count(User.id))) or 0
    total_quiz_results = db.scalar(select(func.count(QuizResult.id))) or 0
    total_reports = db.scalar(select(func.count(Report.id))) or 0

    avg_privacy = db.scalar(select(func.avg(Report.privacy_index)))
    avg_quiz = db.scalar(select(func.avg(QuizResult.score)))

    distribution: dict[str, int] = {
        "beginner": 0,
        "cautious": 0,
        "protected": 0,
    }
    rows = db.execute(
        select(QuizResult.level, func.count(QuizResult.id)).group_by(QuizResult.level)
    ).all()
    for level_name, count_val in rows:
        if level_name in distribution:
            distribution[level_name] = int(count_val)

    return AdminStatsResponse(
        total_users=int(total_users),
        total_quiz_results=int(total_quiz_results),
        total_reports=int(total_reports),
        average_privacy_index=round(float(avg_privacy), 2) if avg_privacy is not None else 0.0,
        average_quiz_score=round(float(avg_quiz), 2) if avg_quiz is not None else 0.0,
        quiz_levels_distribution=distribution,
    )
