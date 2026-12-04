"""Тесты шага 10.3: /me, PATCH /me, /auth/change-password, CRUD /results и DELETE /me."""

from __future__ import annotations

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import AuditLog


@pytest.fixture()
def client_and_db(tmp_path) -> Generator[tuple[TestClient, sessionmaker[Session]], None, None]:
    db_file = tmp_path / "step10_3_test.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    testing_session_local = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app, base_url="http://localhost:3000") as test_client:
        yield test_client, testing_session_local
    app.dependency_overrides.clear()
    engine.dispose()


def test_profile_change_password_results_and_delete_me(
    client_and_db: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, session_factory = client_and_db

    # 1. Регистрация пользователя
    reg_res = client.post(
        "/auth/register",
        json={"email": "alice@digitaltrace.org", "password": "AlicePass2026!Safe"},
    )
    assert reg_res.status_code == 201
    old_token = reg_res.json()["access_token"]
    old_headers = {"Authorization": f"Bearer {old_token}"}

    # 2. Обновление отображаемого имени через PATCH /me
    patch_res = client.patch(
        "/me",
        headers=old_headers,
        json={"display_name": "Алиса Ким"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["display_name"] == "Алиса Ким"

    # 3. Неверный текущий пароль отклоняется с записью в аудит
    bad_pw_res = client.post(
        "/auth/change-password",
        headers=old_headers,
        json={
            "current_password": "WrongPassword99!",
            "new_password": "AliceNewPass2026!Ok",
        },
    )
    assert bad_pw_res.status_code == 400
    assert bad_pw_res.json()["error"]["code"] == "INVALID_CURRENT_PASSWORD"

    # 4. Успешная смена пароля отзывает старый токен и выдаёт новый
    ok_pw_res = client.post(
        "/auth/change-password",
        headers=old_headers,
        json={
            "current_password": "AlicePass2026!Safe",
            "new_password": "AliceNewPass2026!Ok",
        },
    )
    assert ok_pw_res.status_code == 200
    new_token = ok_pw_res.json()["access_token"]
    new_headers = {"Authorization": f"Bearer {new_token}"}

    stale_me = client.get("/me", headers=old_headers)
    assert stale_me.status_code == 401

    fresh_me = client.get("/me", headers=new_headers)
    assert fresh_me.status_code == 200
    assert fresh_me.json()["display_name"] == "Алиса Ким"

    # 5. Сохранение и чтение результатов пользователя
    create_res = client.post(
        "/results",
        headers=new_headers,
        json={
            "privacy_index": 78,
            "score": 80,
            "level": "protected",
            "details": {"fingerprintScore": 70, "questScore": 80, "checklistScore": 85},
        },
    )
    assert create_res.status_code == 201
    list_res = client.get("/results", headers=new_headers)
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # 6. Удаление аккаунта и всех данных через DELETE /me
    del_res = client.delete("/me", headers=new_headers)
    assert del_res.status_code == 204
    after_del = client.get("/me", headers=new_headers)
    assert after_del.status_code == 401

    with session_factory() as db:
        actions = [row.action for row in db.scalars(select(AuditLog)).all()]
        assert "auth.change_password" in actions
        assert "user.delete_own" in actions
