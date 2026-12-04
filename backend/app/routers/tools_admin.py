"""Роутер feature-флагов и обезличенной статистики раздела «Инструменты» (/tools)."""

from __future__ import annotations

from collections.abc import Callable

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.audit import record_audit_event
from app.database import get_db
from app.errors import AppError
from app.models import TOOL_REGISTRY_IDS, ToolFeatureFlag, ToolUsageStat, User, utc_now
from app.schemas import (
    AdminToolStatsResponse,
    ToolFeatureFlagOut,
    ToolFlagsPublicResponse,
    ToolFlagUpdateRequest,
    ToolUsageRecordResponse,
    ToolUsageStatOut,
)
from app.security import require_permission

router = APIRouter(tags=["tools"])

_TOOL_REGISTRY_SET = frozenset(TOOL_REGISTRY_IDS)


def _validate_tool_id(tool_id: str) -> str:
    normalized = tool_id.strip().lower()
    if normalized not in _TOOL_REGISTRY_SET:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            code="TOOL_NOT_FOUND",
            message="Указанный инструмент не найден в реестре.",
        )
    return normalized


def ensure_tool_enabled(db: Session, tool_id: str) -> str:
    """Проверяет, существует ли инструмент и включён ли его feature-флаг."""
    normalized = _validate_tool_id(tool_id)
    flag = db.get(ToolFeatureFlag, normalized)
    if flag is not None and not flag.enabled:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="TOOL_DISABLED",
            message="Этот инструмент временно отключён администратором.",
        )
    return normalized


def require_tool_enabled(tool_id: str) -> Callable[[Session], str]:
    """FastAPI-зависимость для блокировки серверных маршрутов отключённых инструментов (403)."""

    def _dependency(db: Session = Depends(get_db)) -> str:
        return ensure_tool_enabled(db, tool_id)

    return _dependency


def _build_flag_items(db: Session) -> list[ToolFeatureFlagOut]:
    rows = {
        row.tool_id: row
        for row in db.scalars(select(ToolFeatureFlag)).all()
    }
    items: list[ToolFeatureFlagOut] = []
    for tool_id in TOOL_REGISTRY_IDS:
        row = rows.get(tool_id)
        items.append(
            ToolFeatureFlagOut(
                tool_id=tool_id,
                enabled=bool(row.enabled) if row is not None else True,
                updated_at=row.updated_at if row is not None else None,
            )
        )
    return items


@router.get(
    "/tools/flags",
    response_model=ToolFlagsPublicResponse,
    status_code=status.HTTP_200_OK,
    summary="Публичный список feature-флагов инструментов /tools",
)
def get_public_tool_flags(db: Session = Depends(get_db)) -> ToolFlagsPublicResponse:
    """Возвращает карту доступности инструментов (без авторизации и PII)."""
    items = _build_flag_items(db)
    return ToolFlagsPublicResponse(
        flags={item.tool_id: item.enabled for item in items},
        items=items,
    )


@router.post(
    "/tools/{tool_id}/usage",
    response_model=ToolUsageRecordResponse,
    status_code=status.HTTP_200_OK,
    summary="Фиксация обезличенного счётчика использования инструмента",
)
def record_tool_usage(
    tool_id: str,
    db: Session = Depends(get_db),
) -> ToolUsageRecordResponse:
    """Увеличивает агрегированный счётчик запусков инструмента (0 пользовательских данных)."""
    normalized = ensure_tool_enabled(db, tool_id)
    stat = db.get(ToolUsageStat, normalized)
    now = utc_now()
    if stat is None:
        stat = ToolUsageStat(tool_id=normalized, usage_count=1, last_used_at=now)
        db.add(stat)
    else:
        stat.usage_count += 1
        stat.last_used_at = now
    db.commit()
    db.refresh(stat)
    return ToolUsageRecordResponse(
        tool_id=normalized,
        recorded=True,
        usage_count=stat.usage_count,
    )


@router.get(
    "/admin/tools/flags",
    response_model=list[ToolFeatureFlagOut],
    status_code=status.HTTP_200_OK,
    summary="Список feature-флагов инструментов (требуется settings:read)",
)
def list_admin_tool_flags(
    _admin: User = Depends(require_permission("settings:read")),
    db: Session = Depends(get_db),
) -> list[ToolFeatureFlagOut]:
    """Возвращает состояние всех инструментов для панели администратора."""
    return _build_flag_items(db)


@router.put(
    "/admin/tools/flags/{tool_id}",
    response_model=ToolFeatureFlagOut,
    status_code=status.HTTP_200_OK,
    summary="Включение или отключение инструмента администратором (settings:write)",
)
def update_tool_flag(
    tool_id: str,
    payload: ToolFlagUpdateRequest,
    request: Request,
    admin_user: User = Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
) -> ToolFeatureFlagOut:
    """Обновляет feature-флаг инструмента и фиксирует изменение в журнале аудита."""
    normalized = _validate_tool_id(tool_id)
    now = utc_now()
    flag = db.get(ToolFeatureFlag, normalized)
    if flag is None:
        flag = ToolFeatureFlag(
            tool_id=normalized,
            enabled=payload.enabled,
            updated_by_user_id=admin_user.id,
            updated_at=now,
        )
        db.add(flag)
    else:
        flag.enabled = payload.enabled
        flag.updated_by_user_id = admin_user.id
        flag.updated_at = now

    record_audit_event(
        db,
        action="tool.flag_update",
        actor=admin_user,
        target_label=normalized,
        details={"tool_id": normalized, "enabled": payload.enabled},
        result="success",
        request=request,
    )
    db.commit()
    db.refresh(flag)
    return ToolFeatureFlagOut(
        tool_id=flag.tool_id,
        enabled=flag.enabled,
        updated_at=flag.updated_at,
    )


@router.get(
    "/admin/tools/stats",
    response_model=AdminToolStatsResponse,
    status_code=status.HTTP_200_OK,
    summary="Обезличенная статистика использования инструментов (требуется stats:read)",
)
def get_admin_tool_stats(
    _admin: User = Depends(require_permission("stats:read")),
    db: Session = Depends(get_db),
) -> AdminToolStatsResponse:
    """Возвращает агрегированное число запусков по каждому инструменту без PII."""
    flags_by_id = {
        row.tool_id: bool(row.enabled)
        for row in db.scalars(select(ToolFeatureFlag)).all()
    }
    stats_by_id = {
        row.tool_id: row
        for row in db.scalars(select(ToolUsageStat)).all()
    }
    items: list[ToolUsageStatOut] = []
    total_usages = 0
    for tool_id in TOOL_REGISTRY_IDS:
        stat = stats_by_id.get(tool_id)
        count = int(stat.usage_count) if stat is not None else 0
        total_usages += count
        items.append(
            ToolUsageStatOut(
                tool_id=tool_id,
                enabled=flags_by_id.get(tool_id, True),
                usage_count=count,
                last_used_at=stat.last_used_at if stat is not None else None,
            )
        )
    return AdminToolStatsResponse(items=items, total_usages=total_usages)
