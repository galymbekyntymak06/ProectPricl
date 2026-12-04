"""Автотесты шага 10.1: модель прав (RBAC), require_permission, GET /me, миграции и seed."""

from __future__ import annotations

import sqlite3
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def rbac_backend(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_step10_1.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-step-10-1-only-123456")
    monkeypatch.setenv("SEED_ADMIN_EMAIL", "admin@digitaltrace.org")
    monkeypatch.setenv("SEED_ADMIN_PASSWORD", "AdminDemo2026!ChangeMe")
    monkeypatch.setenv("SEED_MODERATOR_EMAIL", "moderator@digitaltrace.org")
    monkeypatch.setenv("SEED_MODERATOR_PASSWORD", "ModeratorDemo2026!ChangeMe")
    monkeypatch.setenv("SEED_USER_EMAIL", "user@digitaltrace.org")
    monkeypatch.setenv("SEED_USER_PASSWORD", "UserDemo2026!ChangeMe")

    from app import config, database

    config.get_settings.cache_clear()
    new_engine = database.create_db_engine(f"sqlite:///{db_file}")
    database.engine = new_engine
    database.SessionLocal.configure(bind=new_engine)
    database.init_db(new_engine)

    import seed as seed_module

    seed_module.SessionLocal = database.SessionLocal
    seed_module.init_db = lambda: database.init_db(new_engine)

    from app.main import create_app

    app = create_app()
    yield TestClient(app), seed_module, database

    new_engine.dispose()


def test_permission_matrix_least_privilege() -> None:
    from app.core.permissions import (
        ALL_PERMISSIONS,
        get_permission_matrix,
        get_permissions_for_role,
        has_permission,
    )

    matrix = get_permission_matrix()
    assert set(matrix.keys()) == {"user", "moderator", "admin"}

    user_perms = set(get_permissions_for_role("user"))
    mod_perms = set(get_permissions_for_role("moderator"))
    admin_perms = set(get_permissions_for_role("admin"))

    # Принцип наследования и наименьших привилегий
    assert user_perms < mod_perms < admin_perms
    assert admin_perms == set(ALL_PERMISSIONS)

    # Модератор не имеет доступа к пользователям, ролям, аудиту, экспорту и настройкам
    for forbidden_for_mod in (
        "users:read",
        "users:update_role",
        "users:block",
        "users:delete",
        "audit:read",
        "export:run",
        "settings:write",
    ):
        assert not has_permission("moderator", forbidden_for_mod)
        assert not has_permission("user", forbidden_for_mod)

    assert has_permission("moderator", "content:write")
    assert has_permission("moderator", "stats:read_quiz")
    assert not has_permission("user", "content:write")
    assert get_permissions_for_role("unknown") == []


def test_seed_provisions_three_demo_roles_and_stage10_tables(rbac_backend) -> None:
    _, seed_module, database = rbac_backend
    users_count, reports_count = seed_module.run_seed()

    assert users_count == 11
    assert reports_count == 75

    from sqlalchemy import select
    from app.models import (
        AuditLog,
        ContentArticle,
        ContentChecklistItem,
        ContentQuestion,
        SecuritySettings,
        User,
    )

    db = database.SessionLocal()
    try:
        roles_by_email = {
            row.email: row.role for row in db.scalars(select(User)).all()
        }
        assert roles_by_email["user@digitaltrace.org"] == "user"
        assert roles_by_email["moderator@digitaltrace.org"] == "moderator"
        assert roles_by_email["admin@digitaltrace.org"] == "admin"

        assert db.get(SecuritySettings, 1) is not None
        assert len(db.scalars(select(ContentQuestion)).all()) == 10
        assert len(db.scalars(select(ContentChecklistItem)).all()) == 12
        assert len(db.scalars(select(ContentArticle)).all()) == 6
        assert len(db.scalars(select(AuditLog)).all()) >= 1
    finally:
        db.close()

    # Повторный запуск seed полностью идемпотентен
    users_again, reports_again = seed_module.run_seed()
    assert users_again == 11
    assert reports_again == 75


@pytest.mark.parametrize(
    ("email", "password", "expected_role", "expected_admin_stats_status"),
    [
        ("user@digitaltrace.org", "UserDemo2026!ChangeMe", "user", 403),
        ("moderator@digitaltrace.org", "ModeratorDemo2026!ChangeMe", "moderator", 403),
        ("admin@digitaltrace.org", "AdminDemo2026!ChangeMe", "admin", 200),
    ],
)
def test_me_returns_permissions_and_require_permission_enforces_access(
    rbac_backend,
    email: str,
    password: str,
    expected_role: str,
    expected_admin_stats_status: int,
) -> None:
    client, seed_module, _ = rbac_backend
    seed_module.run_seed()

    # Без токена -> 401
    assert client.get("/me").status_code == 401
    assert client.get("/admin/stats").status_code == 401

    login_res = client.post("/auth/login", json={"email": email, "password": password})
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    me_res = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    me_body = me_res.json()
    assert me_body["role"] == expected_role
    assert "profile:read" in me_body["permissions"]
    assert "password_hash" not in me_body
    assert "token_version" not in me_body

    if expected_role == "moderator":
        assert "content:write" in me_body["permissions"]
        assert "users:read" not in me_body["permissions"]

    stats_res = client.get("/admin/stats", headers={"Authorization": f"Bearer {token}"})
    assert stats_res.status_code == expected_admin_stats_status


def test_role_change_and_block_enforced_from_db_immediately(rbac_backend) -> None:
    client, seed_module, database = rbac_backend
    seed_module.run_seed()

    login_res = client.post(
        "/auth/login",
        json={"email": "user@digitaltrace.org", "password": "UserDemo2026!ChangeMe"},
    )
    assert login_res.status_code == 200
    user_token = login_res.json()["access_token"]

    # Имитируем изменение роли в БД (без перевыпуска токена клиентом)
    from sqlalchemy import select
    from app.models import User

    db = database.SessionLocal()
    try:
        user = db.scalar(select(User).where(User.email == "user@digitaltrace.org"))
        assert user is not None
        user.role = "moderator"
        db.commit()
    finally:
        db.close()

    # Старый токен с ролью user отклоняется (401 TOKEN_REVOKED) из-за проверки роли из БД
    stale_res = client.get("/me", headers={"Authorization": f"Bearer {user_token}"})
    assert stale_res.status_code == 401

    # Новый вход сразу даёт права moderator
    relogin = client.post(
        "/auth/login",
        json={"email": "user@digitaltrace.org", "password": "UserDemo2026!ChangeMe"},
    )
    assert relogin.status_code == 200
    new_token = relogin.json()["access_token"]
    assert relogin.json()["user"]["role"] == "moderator"
    assert "content:write" in relogin.json()["user"]["permissions"]

    # Блокировка учётной записи действует мгновенно
    db = database.SessionLocal()
    try:
        user = db.scalar(select(User).where(User.email == "user@digitaltrace.org"))
        assert user is not None
        user.is_active = False
        db.commit()
    finally:
        db.close()

    blocked_me = client.get("/me", headers={"Authorization": f"Bearer {new_token}"})
    assert blocked_me.status_code == 403

    blocked_refresh = client.post(
        "/auth/refresh",
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert blocked_refresh.status_code == 401


def test_sqlite_migrations_upgrade_legacy_users_table(tmp_path: Path) -> None:
    legacy_db = tmp_path / "legacy_stage8.db"
    conn = sqlite3.connect(legacy_db)
    conn.execute(
        """
        CREATE TABLE users (
            id INTEGER PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(16) NOT NULL DEFAULT 'user',
            created_at DATETIME NOT NULL
        );
        """
    )
    conn.execute(
        "INSERT INTO users (id, email, password_hash, role, created_at) VALUES (1, 'legacy@example.org', 'hash', 'user', '2026-01-01T00:00:00Z');"
    )
    conn.commit()
    conn.close()

    from app import database

    legacy_engine = database.create_db_engine(f"sqlite:///{legacy_db}")
    try:
        database.init_db(legacy_engine)
        verify_conn = sqlite3.connect(legacy_db)
        cols = {row[1] for row in verify_conn.execute("PRAGMA table_info(users);").fetchall()}
        row = verify_conn.execute("SELECT email, is_active, token_version FROM users WHERE id=1;").fetchone()
        verify_conn.close()

        assert {"display_name", "is_active", "failed_login_attempts", "locked_until", "token_version", "last_login_at"} <= cols
        assert row == ("legacy@example.org", 1, 1)
    finally:
        legacy_engine.dispose()
