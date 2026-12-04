"""ORM-модели пользователей, результатов квеста и отчётов приватности."""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.permissions import Role, get_permissions_for_role
from app.database import Base


def utc_now() -> datetime:
    """Возвращает текущее время в UTC."""
    return datetime.now(timezone.utc)


class UserRole(str, Enum):
    """Роли учётных записей."""

    USER = Role.USER.value
    MODERATOR = Role.MODERATOR.value
    ADMIN = Role.ADMIN.value


class User(Base):
    """Пользователь опционального облачного режима."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    display_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False, default=UserRole.USER.value)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    failed_login_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    locked_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    token_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    password_reset_token_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    password_reset_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    last_login_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )

    quiz_results: Mapped[list[QuizResult]] = relationship(
        "QuizResult",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    reports: Mapped[list[Report]] = relationship(
        "Report",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    @property
    def permissions(self) -> list[str]:
        """Возвращает права пользователя согласно его текущей роли в БД."""
        return get_permissions_for_role(self.role)


class QuizResult(Base):
    """Результат прохождения квеста безопасности пользователем."""

    __tablename__ = "quiz_results"
    __table_args__ = (Index("ix_quiz_results_user_created", "user_id", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    level: Mapped[str] = mapped_column(String(32), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )

    user: Mapped[User] = relationship("User", back_populates="quiz_results")
    report: Mapped[Report | None] = relationship("Report", back_populates="quiz_result")


class Report(Base):
    """Сохранённый отчёт индекса приватности."""

    __tablename__ = "reports"
    __table_args__ = (Index("ix_reports_user_created", "user_id", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    quiz_result_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("quiz_results.id", ondelete="SET NULL"),
        nullable=True,
    )
    privacy_index: Mapped[int] = mapped_column(Integer, nullable=False)
    details: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )

    user: Mapped[User] = relationship("User", back_populates="reports")
    quiz_result: Mapped[QuizResult | None] = relationship(
        "QuizResult",
        back_populates="report",
    )


class AuditLog(Base):
    """Неизменяемый журнал аудита критичных действий (только добавление и чтение)."""

    __tablename__ = "audit_logs"
    __table_args__ = (
        Index("ix_audit_logs_created", "created_at"),
        Index("ix_audit_logs_action_created", "action", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    actor_user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    actor_email: Mapped[str] = mapped_column(String(255), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(16), nullable=False)
    target_user_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    target_label: Mapped[str | None] = mapped_column(String(255), nullable=True)
    action: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    details: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    ip_truncated: Mapped[str] = mapped_column(String(64), nullable=False, default="unknown")
    result: Mapped[str] = mapped_column(String(24), nullable=False, default="success")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )


class SecuritySettings(Base):
    """Глобальные настройки безопасности (одна строка id=1)."""

    __tablename__ = "security_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    max_failed_login_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    login_lockout_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    exports_per_minute: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    registration_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    updated_by_user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )


TOOL_REGISTRY_IDS: tuple[str, ...] = (
    "exif-cleaner",
    "phishing-link",
    "message-analyzer",
    "password-generator",
    "text-encryption",
    "permissions-audit",
    "pwned-check",
    "headers-check",
    "protection-plan",
    "deletion-request",
    "privacy-guides",
    "hacked-wizard",
    "parents-mode",
    "privacy-comparison",
)


class ToolFeatureFlag(Base):
    """Feature-флаг включения/отключения инструмента раздела /tools администратором."""

    __tablename__ = "tool_feature_flags"

    tool_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    updated_by_user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )


class ToolUsageStat(Base):
    """Обезличенный счётчик запусков инструмента (без персональных или пользовательских данных)."""

    __tablename__ = "tool_usage_stats"

    tool_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    usage_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_used_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )



class ContentQuestion(Base):
    """Управляемый модератором вопрос квеста безопасности."""

    __tablename__ = "content_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    topic_key: Mapped[str] = mapped_column(String(64), nullable=False)
    title_ru: Mapped[str] = mapped_column(String(200), nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    scenario_ru: Mapped[str] = mapped_column(String(1200), nullable=False)
    scenario_en: Mapped[str] = mapped_column(String(1200), nullable=False)
    options: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    updated_by_user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )


class ContentChecklistItem(Base):
    """Управляемый модератором пункт чек-листа защиты."""

    __tablename__ = "content_checklist_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(32), nullable=False, default="browser")
    title_ru: Mapped[str] = mapped_column(String(200), nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    tip_ru: Mapped[str] = mapped_column(String(600), nullable=False)
    tip_en: Mapped[str] = mapped_column(String(600), nullable=False)
    guide_ru: Mapped[str] = mapped_column(String(800), nullable=False)
    guide_en: Mapped[str] = mapped_column(String(800), nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    updated_by_user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )


class ContentArticle(Base):
    """Управляемый модератором материал разделов «Законы и права» и «Источники»."""

    __tablename__ = "content_articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    section: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    title_ru: Mapped[str] = mapped_column(String(200), nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    summary_ru: Mapped[str] = mapped_column(String(1200), nullable=False)
    summary_en: Mapped[str] = mapped_column(String(1200), nullable=False)
    source_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    updated_by_user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )
