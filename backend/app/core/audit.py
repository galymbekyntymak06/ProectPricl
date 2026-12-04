"""Хелпер записи неизменяемых событий в журнал аудита (AuditLog)."""

from __future__ import annotations

from typing import Any

from fastapi import Request
from sqlalchemy.orm import Session

from app.models import AuditLog, User
from app.security import truncate_ip


def extract_client_ip(request: Request | None) -> str:
    """Извлекает IP клиента с учётом прокси и маскирует последний октет."""
    if request is None:
        return "unknown"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return truncate_ip(forwarded)
    if request.client is not None:
        return truncate_ip(request.client.host)
    return "unknown"


def record_audit_event(
    db: Session,
    *,
    action: str,
    actor: User | None = None,
    actor_email: str | None = None,
    actor_role: str | None = None,
    target_user_id: int | None = None,
    target_label: str | None = None,
    details: dict[str, Any] | None = None,
    result: str = "success",
    request: Request | None = None,
) -> AuditLog:
    """Добавляет запись в таблицу audit_logs в рамках текущей транзакции (или вызывающий коммитит сам)."""
    entry = AuditLog(
        actor_user_id=actor.id if actor is not None else None,
        actor_email=actor_email or (actor.email if actor is not None else "system"),
        actor_role=actor_role or (actor.role if actor is not None else "system"),
        target_user_id=target_user_id,
        target_label=target_label,
        action=action,
        details=details or {},
        ip_truncated=extract_client_ip(request),
        result=result,
    )
    db.add(entry)
    return entry
