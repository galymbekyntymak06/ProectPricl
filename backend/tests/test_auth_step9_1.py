"""Автотесты этапа 9.1: роли, httpOnly refresh cookie, CSRF, lockout, logout и seed.py."""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def isolated_backend(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_step9_1.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-step-9-1-only-123456")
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
    yield TestClient(app), seed_module

    new_engine.dispose()


def test_seed_creates_demo_accounts_and_75_records_idempotently(isolated_backend) -> None:
    _, seed_module = isolated_backend
    users_count, reports_count = seed_module.run_seed()
    assert users_count == 11
    assert reports_count == 75

    # Повторный запуск не создаёт дубликатов
    users_again, reports_again = seed_module.run_seed()
    assert users_again == 11
    assert reports_again == 75


def test_login_refresh_csrf_logout_and_rbac(isolated_backend) -> None:
    client, seed_module = isolated_backend
    seed_module.run_seed()

    # Вход обычным пользователем
    user_login = client.post(
        "/auth/login",
        json={
            "email": "user@digitaltrace.org",
            "password": "UserDemo2026!ChangeMe",
        },
    )
    assert user_login.status_code == 200
    body = user_login.json()
    assert body["user"]["role"] == "user"
    user_token = body["access_token"]
    assert "refresh_token" in user_login.cookies

    # Пользователь не может открыть /admin/stats -> 403
    forbidden_res = client.get(
        "/admin/stats",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden_res.status_code == 403

    # Refresh без CSRF-заголовка Origin / X-Requested-With отклоняется
    csrf_blocked = client.post("/auth/refresh")
    assert csrf_blocked.status_code == 403

    # Refresh с X-Requested-With продлевает сессию
    refreshed = client.post(
        "/auth/refresh",
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert refreshed.status_code == 200
    new_token = refreshed.json()["access_token"]
    assert new_token

    # Logout отзывает token_version и очищает refresh_token
    logout_res = client.post(
        "/auth/logout",
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert logout_res.status_code == 204

    revoked_me = client.get(
        "/me",
        headers={"Authorization": f"Bearer {new_token}"},
    )
    assert revoked_me.status_code == 401

    revoked_refresh = client.post(
        "/auth/refresh",
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert revoked_refresh.status_code == 401

    # Вход администратором и доступ к /admin/stats
    admin_login = client.post(
        "/auth/login",
        json={
            "email": "admin@digitaltrace.org",
            "password": "AdminDemo2026!ChangeMe",
        },
    )
    assert admin_login.status_code == 200
    assert admin_login.json()["user"]["role"] == "admin"
    admin_token = admin_login.json()["access_token"]

    stats_res = client.get(
        "/admin/stats",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert stats_res.status_code == 200
    assert stats_res.json()["total_reports"] == 75


def test_account_lockout_after_five_failed_logins(isolated_backend) -> None:
    client, seed_module = isolated_backend
    seed_module.run_seed()

    for attempt in range(4):
        res = client.post(
            "/auth/login",
            json={
                "email": "user@digitaltrace.org",
                "password": "WrongPassword99",
            },
        )
        assert res.status_code == 401, f"Attempt {attempt + 1} failed unexpectedly"

    locked_res = client.post(
        "/auth/login",
        json={
            "email": "user@digitaltrace.org",
            "password": "WrongPassword99",
        },
    )
    assert locked_res.status_code == 429
    assert locked_res.json()["error"]["code"] == "ACCOUNT_LOCKED"

    # Даже с верным паролем заблокированный аккаунт временно отклонён
    blocked_valid = client.post(
        "/auth/login",
        json={
            "email": "user@digitaltrace.org",
            "password": "UserDemo2026!ChangeMe",
        },
    )
    assert blocked_valid.status_code == 429
