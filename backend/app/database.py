"""Подключение к SQLite через SQLAlchemy и управление сессиями."""

from __future__ import annotations

from collections.abc import Generator
from typing import Any

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    """Базовый класс ORM-моделей."""


def create_db_engine(database_url: str | None = None) -> Engine:
    """Создаёт SQLAlchemy Engine с поддержкой SQLite и внешних ключей."""
    url = database_url or get_settings().database_url
    connect_args: dict[str, Any] = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False

    db_engine = create_engine(
        url,
        connect_args=connect_args,
        pool_pre_ping=True,
    )

    if url.startswith("sqlite"):

        @event.listens_for(db_engine, "connect")
        def _set_sqlite_pragmas(dbapi_connection: Any, _connection_record: Any) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON;")
            if ":memory:" not in url:
                cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.close()

    return db_engine


engine = create_db_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

_USER_COLUMN_MIGRATIONS: tuple[tuple[str, str], ...] = (
    ("display_name", "VARCHAR(120)"),
    ("is_active", "BOOLEAN NOT NULL DEFAULT 1"),
    ("failed_login_attempts", "INTEGER NOT NULL DEFAULT 0"),
    ("locked_until", "DATETIME"),
    ("token_version", "INTEGER NOT NULL DEFAULT 1"),
    ("password_reset_token_hash", "VARCHAR(128)"),
    ("password_reset_expires_at", "DATETIME"),
    ("last_login_at", "DATETIME"),
)


def run_migrations(target_engine: Engine | None = None) -> None:
    """Идемпотентно добавляет недостающие столбцы в SQLite и дефолтные настройки."""
    active_engine = target_engine or engine
    if active_engine.dialect.name == "sqlite":
        with active_engine.begin() as conn:
            rows = conn.execute(text("PRAGMA table_info(users);")).fetchall()
            existing_cols = {str(row[1]) for row in rows}
            for col_name, col_ddl in _USER_COLUMN_MIGRATIONS:
                if col_name not in existing_cols:
                    conn.execute(
                        text(f"ALTER TABLE users ADD COLUMN {col_name} {col_ddl};")
                    )

    from sqlalchemy import select

    from app.models import SecuritySettings, TOOL_REGISTRY_IDS, ToolFeatureFlag

    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=active_engine)
    db = session_factory()
    try:
        changed = False
        existing_settings = db.get(SecuritySettings, 1)
        if existing_settings is None:
            settings_cfg = get_settings()
            db.add(
                SecuritySettings(
                    id=1,
                    max_failed_login_attempts=settings_cfg.max_failed_login_attempts,
                    login_lockout_minutes=settings_cfg.login_lockout_minutes,
                    exports_per_minute=10,
                    registration_enabled=True,
                )
            )
            changed = True

        existing_tool_ids = set(db.scalars(select(ToolFeatureFlag.tool_id)).all())
        for tool_id in TOOL_REGISTRY_IDS:
            if tool_id not in existing_tool_ids:
                db.add(ToolFeatureFlag(tool_id=tool_id, enabled=True))
                changed = True

        if changed:
            db.commit()
    finally:
        db.close()


def init_db(target_engine: Engine | None = None) -> None:
    """Создаёт таблицы базы данных и применяет миграции."""
    from app import models  # noqa: F401

    active_engine = target_engine or engine
    Base.metadata.create_all(bind=active_engine)
    run_migrations(active_engine)


def get_db() -> Generator[Session, None, None]:
    """Зависимость FastAPI для выдачи и закрытия сессии БД."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
