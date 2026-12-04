"""Тесты шага 12.1: feature-флаги инструментов /tools, RBAC администратора, аудит и счётчики."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def tools_backend(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_step12_1.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-step-12-1-only-654321")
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
    seed_module.run_seed()

    from app.main import create_app

    app = create_app()
    yield TestClient(app), database

    new_engine.dispose()


def _login(client: TestClient, email: str, password: str) -> str:
    response = client.post("/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return response.json()["access_token"]


def test_public_flags_list_all_14_tools_enabled_by_default(tools_backend) -> None:
    client, _ = tools_backend
    res = client.get("/tools/flags")
    assert res.status_code == 200
    data = res.json()
    assert len(data["flags"]) == 14
    assert all(enabled is True for enabled in data["flags"].values())
    assert data["flags"]["exif-cleaner"] is True
    assert data["flags"]["pwned-check"] is True
    assert data["flags"]["privacy-comparison"] is True


def test_tool_usage_counter_increments_and_blocks_unknown_tool(tools_backend) -> None:
    client, _ = tools_backend

    ok1 = client.post("/tools/exif-cleaner/usage")
    assert ok1.status_code == 200
    assert ok1.json() == {"tool_id": "exif-cleaner", "recorded": True, "usage_count": 1}

    ok2 = client.post("/tools/exif-cleaner/usage")
    assert ok2.status_code == 200
    assert ok2.json()["usage_count"] == 2

    unknown = client.post("/tools/non-existent-tool/usage")
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "TOOL_NOT_FOUND"


def test_admin_feature_flag_toggle_blocks_disabled_tool_and_logs_audit(tools_backend) -> None:
    client, database = tools_backend

    # Неавторизованный и обычный пользователь/модератор получают 401/403
    assert client.get("/admin/tools/flags").status_code == 401
    assert client.get("/admin/tools/stats").status_code == 401

    user_token = _login(client, "user@digitaltrace.org", "UserDemo2026!ChangeMe")
    mod_token = _login(client, "moderator@digitaltrace.org", "ModeratorDemo2026!ChangeMe")
    admin_token = _login(client, "admin@digitaltrace.org", "AdminDemo2026!ChangeMe")

    assert (
        client.put(
            "/admin/tools/flags/pwned-check",
            json={"enabled": False},
            headers={"Authorization": f"Bearer {user_token}"},
        ).status_code
        == 403
    )
    assert (
        client.put(
            "/admin/tools/flags/pwned-check",
            json={"enabled": False},
            headers={"Authorization": f"Bearer {mod_token}"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/admin/tools/stats",
            headers={"Authorization": f"Bearer {mod_token}"},
        ).status_code
        == 403
    )

    # Администратор выключает инструмент pwned-check
    toggle_off = client.put(
        "/admin/tools/flags/pwned-check",
        json={"enabled": False},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert toggle_off.status_code == 200
    assert toggle_off.json()["tool_id"] == "pwned-check"
    assert toggle_off.json()["enabled"] is False

    # Публичный эндпоинт флагов сразу отражает выключение
    public_flags = client.get("/tools/flags").json()["flags"]
    assert public_flags["pwned-check"] is False

    # Запрос к отключённому инструменту возвращает 403 TOOL_DISABLED
    disabled_use = client.post("/tools/pwned-check/usage")
    assert disabled_use.status_code == 403
    assert disabled_use.json()["error"]["code"] == "TOOL_DISABLED"

    # В журнале аудита зафиксировано переключение флага
    from sqlalchemy import select
    from app.models import AuditLog

    db = database.SessionLocal()
    try:
        audit_rows = db.scalars(
            select(AuditLog).where(AuditLog.action == "tool.flag_update")
        ).all()
        assert len(audit_rows) == 1
        assert audit_rows[0].target_label == "pwned-check"
        assert audit_rows[0].details == {"tool_id": "pwned-check", "enabled": False}
    finally:
        db.close()

    # Администратор включает обратно — вызов снова разрешён и статистика видна
    toggle_on = client.put(
        "/admin/tools/flags/pwned-check",
        json={"enabled": True},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert toggle_on.status_code == 200
    assert toggle_on.json()["enabled"] is True

    assert client.post("/tools/pwned-check/usage").status_code == 200
    stats_res = client.get(
        "/admin/tools/stats",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert stats_res.status_code == 200
    stats_body = stats_res.json()
    assert stats_body["total_usages"] == 1
    by_id = {row["tool_id"]: row for row in stats_body["items"]}
    assert by_id["pwned-check"]["usage_count"] == 1
    assert by_id["pwned-check"]["enabled"] is True
