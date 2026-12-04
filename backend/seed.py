"""Seed-скрипт для создания трёх демо-аккаунтов (user/moderator/admin) и тестовых данных."""

from __future__ import annotations

import argparse
import os
import secrets
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import func, select


def _load_seed_environment() -> None:
    backend_dir = Path(__file__).resolve().parent
    env_file = backend_dir / ".env"
    example_file = backend_dir / ".env.example"

    if env_file.exists():
        load_dotenv(env_file, override=False)
    if example_file.exists():
        load_dotenv(example_file, override=False)


_load_seed_environment()

from app.database import SessionLocal, init_db  # noqa: E402
from app.models import (  # noqa: E402
    AuditLog,
    ContentArticle,
    ContentChecklistItem,
    ContentQuestion,
    QuizResult,
    Report,
    SecuritySettings,
    User,
    UserRole,
    utc_now,
)
from app.security import hash_password  # noqa: E402

TARGET_RECORDS_COUNT = 75

DEMO_PARTICIPANTS = (
    "elena.k@example.org",
    "artem.v@example.org",
    "alina.s@example.org",
    "maksim.r@example.org",
    "daria.m@example.org",
    "timur.n@example.org",
    "olga.p@example.org",
    "ivan.b@example.org",
)

SEED_QUESTIONS = (
    ("phishing-email", "phishingEmail", "Письмо о «срочной блокировке аккаунта»", "Urgent 'Account Suspension' Email"),
    ("public-wifi", "publicWifi", "Бесплатный Wi-Fi в кафе или аэропорту", "Free Open Wi-Fi at a Cafe or Airport"),
    ("mic-access", "micAccess", "Запрос микрофона от простой утилиты", "Microphone Prompt from a Utility App"),
    ("social-login", "socialLogin", "Кнопка «Войти через соцсеть»", "'Sign in with Social Network' Button"),
    ("bank-call", "bankCall", "Неожиданный «звонок из банка»", "Unexpected 'Bank Security' Call"),
    ("free-app", "freeApp", "Бесплатный редактор с передачей данных", "Free App with Broad Data Sharing"),
    ("suspicious-link", "suspiciousLink", "Странная ссылка от друга в чате", "Odd Link from a Friend in Chat"),
    ("shared-computer", "sharedComputer", "Вход в почту на общем компьютере", "Checking Email on a Shared PC"),
    ("software-updates", "softwareUpdates", "Уведомления об обновлениях безопасности", "System & Browser Security Updates"),
    ("geotag-post", "geotagPost", "Публикация фото с геотегами", "Holiday Photos with Real-Time Geotags"),
)

SEED_CHECKLIST = (
    ("password-manager", "accounts", "Уникальные пароли в менеджере паролей", "Unique passwords via password manager"),
    ("two-factor-auth", "accounts", "Двухфакторная защита (2FA)", "Two-factor authentication (2FA)"),
    ("tracker-blocker", "browser", "Блокировщик трекеров в браузере", "Tracker blocker in browser"),
    ("third-party-cookies", "browser", "Запрет сторонних cookies", "Block third-party cookies"),
    ("private-dns", "browser", "Шифрованный DNS (DoH / Private DNS)", "Encrypted DNS (DoH / Private DNS)"),
    ("browser-updates", "devices", "Автоматические обновления браузера и ОС", "Automatic browser & OS updates"),
    ("app-permissions", "devices", "Ревизия разрешений приложений", "Review smartphone app permissions"),
    ("separate-emails", "accounts", "Отдельный email или алиасы для покупок", "Separate email or aliases"),
    ("backup-recovery", "accounts", "Резервные коды восстановления 2FA", "Backup 2FA recovery codes"),
    ("wifi-auto-join", "devices", "Отключён автовход в открытый Wi-Fi", "Disable auto-join for open Wi-Fi"),
    ("social-privacy", "accounts", "Ограничена видимость профиля в соцсетях", "Audit social profile visibility"),
    ("lock-screen", "devices", "Надёжный PIN-код и скрытые уведомления", "Strong PIN & hidden previews"),
)

SEED_ARTICLES = (
    ("gdpr-consent", "rights", "Согласие на обработку данных (GDPR)", "Consent & Transparency (GDPR)", "https://eur-lex.europa.eu/eli/reg/2016/679/oj"),
    ("law-152fz", "rights", "Права субъекта данных по 152-ФЗ", "Data Subject Rights under 152-FZ", "https://pravo.gov.ru"),
    ("law-94v", "rights", "Защита персональных данных в РК (№ 94-V)", "Personal Data Protection (Law No. 94-V)", "https://adilet.zan.kz"),
    ("eff-cover-tracks", "sources", "EFF — Cover Your Tracks", "EFF — Cover Your Tracks", "https://coveryourtracks.eff.org"),
    ("mdn-web-apis", "sources", "MDN Web Docs — Web APIs", "MDN Web Docs — Web APIs", "https://developer.mozilla.org/en-US/docs/Web/API"),
    ("owasp-auth", "sources", "OWASP Authentication Cheat Sheet", "OWASP Authentication Cheat Sheet", "https://cheatsheetseries.owasp.org"),
)


def _resolve_level(score: int) -> str:
    if score >= 16:
        return "protected"
    if score >= 9:
        return "cautious"
    return "beginner"


def _upsert_demo_user(
    db,
    *,
    email: str,
    password: str,
    role: str,
    display_name: str,
) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            email=email,
            display_name=display_name,
            password_hash=hash_password(password),
            role=role,
            is_active=True,
        )
        db.add(user)
        db.flush()
    else:
        user.role = role
        user.is_active = True
        if not user.display_name:
            user.display_name = display_name
    return user


def run_seed(reset: bool = False) -> tuple[int, int]:
    """Создаёт демо-аккаунты user/moderator/admin и наполняет БД тестовыми данными."""
    _load_seed_environment()

    admin_email = os.getenv("SEED_ADMIN_EMAIL", "").strip().lower()
    admin_password = os.getenv("SEED_ADMIN_PASSWORD", "").strip()
    moderator_email = os.getenv("SEED_MODERATOR_EMAIL", "").strip().lower()
    moderator_password = os.getenv("SEED_MODERATOR_PASSWORD", "").strip()
    user_email = os.getenv("SEED_USER_EMAIL", "").strip().lower()
    user_password = os.getenv("SEED_USER_PASSWORD", "").strip()

    if (
        not admin_email
        or not admin_password
        or not moderator_email
        or not moderator_password
        or not user_email
        or not user_password
    ):
        raise RuntimeError(
            "Не заданы SEED_ADMIN_*, SEED_MODERATOR_* и SEED_USER_* в окружении."
        )

    init_db()
    db = SessionLocal()
    try:
        admin_user = _upsert_demo_user(
            db,
            email=admin_email,
            password=admin_password,
            role=UserRole.ADMIN.value,
            display_name="Администратор",
        )
        _upsert_demo_user(
            db,
            email=moderator_email,
            password=moderator_password,
            role=UserRole.MODERATOR.value,
            display_name="Модератор контента",
        )
        demo_user = _upsert_demo_user(
            db,
            email=user_email,
            password=user_password,
            role=UserRole.USER.value,
            display_name="Демо пользователь",
        )

        participant_users: list[User] = [demo_user]
        for idx, email in enumerate(DEMO_PARTICIPANTS, start=1):
            participant = db.scalar(select(User).where(User.email == email))
            if participant is None:
                participant = User(
                    email=email,
                    display_name=f"Участник #{idx}",
                    password_hash=hash_password(secrets.token_urlsafe(18)),
                    role=UserRole.USER.value,
                    is_active=True,
                )
                db.add(participant)
                db.flush()
            participant_users.append(participant)

        if reset:
            db.query(Report).delete()
            db.query(QuizResult).delete()
            db.flush()

        # Настройки безопасности по умолчанию
        if db.get(SecuritySettings, 1) is None:
            db.add(
                SecuritySettings(
                    id=1,
                    max_failed_login_attempts=5,
                    login_lockout_minutes=15,
                    exports_per_minute=10,
                    registration_enabled=True,
                    updated_by_user_id=admin_user.id,
                )
            )

        # Контент квеста, чек-листа и статей (идемпотентно по slug)
        for order_idx, (slug, topic_key, title_ru, title_en) in enumerate(SEED_QUESTIONS, start=1):
            if db.scalar(select(ContentQuestion).where(ContentQuestion.slug == slug)) is None:
                db.add(
                    ContentQuestion(
                        slug=slug,
                        topic_key=topic_key,
                        title_ru=title_ru,
                        title_en=title_en,
                        scenario_ru=f"Учебный сценарий по теме «{title_ru}».",
                        scenario_en=f"Practice scenario for '{title_en}'.",
                        options=[
                            {"id": "a", "points": 0, "label_ru": "Рискованный шаг", "label_en": "Risky choice"},
                            {"id": "b", "points": 1, "label_ru": "Частичная защита", "label_en": "Partial defense"},
                            {"id": "c", "points": 2, "label_ru": "Безопасное решение", "label_en": "Safe action"},
                        ],
                        is_published=True,
                        sort_order=order_idx,
                        updated_by_user_id=admin_user.id,
                    )
                )

        for order_idx, (slug, category, title_ru, title_en) in enumerate(SEED_CHECKLIST, start=1):
            if db.scalar(select(ContentChecklistItem).where(ContentChecklistItem.slug == slug)) is None:
                db.add(
                    ContentChecklistItem(
                        slug=slug,
                        category=category,
                        title_ru=title_ru,
                        title_en=title_en,
                        tip_ru="Практическая привычка для снижения цифрового следа.",
                        tip_en="Practical habit to shrink your digital footprint.",
                        guide_ru="Откройте настройки безопасности и примените рекомендованный параметр.",
                        guide_en="Open security settings and apply the recommended option.",
                        is_published=True,
                        sort_order=order_idx,
                        updated_by_user_id=admin_user.id,
                    )
                )

        for order_idx, (slug, section, title_ru, title_en, source_url) in enumerate(SEED_ARTICLES, start=1):
            if db.scalar(select(ContentArticle).where(ContentArticle.slug == slug)) is None:
                db.add(
                    ContentArticle(
                        slug=slug,
                        section=section,
                        title_ru=title_ru,
                        title_en=title_en,
                        summary_ru="Проверенный справочный материал о приватности и правах.",
                        summary_en="Verified reference material covering privacy rights and browser safety.",
                        source_url=source_url,
                        is_published=True,
                        sort_order=order_idx,
                        updated_by_user_id=admin_user.id,
                    )
                )

        if (db.scalar(select(func.count(AuditLog.id))) or 0) == 0:
            db.add(
                AuditLog(
                    actor_user_id=admin_user.id,
                    actor_email=admin_user.email,
                    actor_role=admin_user.role,
                    target_user_id=None,
                    target_label="system:seed",
                    action="seed:initialized",
                    details={"roles_seeded": ["user", "moderator", "admin"]},
                    ip_truncated="127.0.0.0",
                    result="success",
                )
            )

        existing_reports = db.scalar(select(func.count(Report.id))) or 0
        if existing_reports < TARGET_RECORDS_COUNT:
            records_to_create = TARGET_RECORDS_COUNT - int(existing_reports)
            now = utc_now()

            for idx in range(records_to_create):
                owner = demo_user if idx < 15 else participant_users[idx % len(participant_users)]
                days_ago = max(0, 29 - (idx % 30))
                created_at = now - timedelta(days=days_ago, hours=(idx * 3) % 24)

                if owner.id == demo_user.id:
                    score = min(20, 8 + idx)
                    checklist_done = min(12, 3 + (idx // 2))
                    uniqueness = max(22, 76 - idx * 3)
                else:
                    score = 5 + ((idx * 7) % 16)
                    checklist_done = 2 + ((idx * 5) % 11)
                    uniqueness = 25 + ((idx * 13) % 65)

                level = _resolve_level(score)
                privacy_index = max(
                    10,
                    min(
                        98,
                        round(
                            0.30 * (100 - uniqueness)
                            + 0.35 * ((score / 20) * 100)
                            + 0.35 * ((checklist_done / 12) * 100)
                        ),
                    ),
                )

                quiz_row = QuizResult(
                    user_id=owner.id,
                    score=score,
                    level=level,
                    created_at=created_at,
                )
                db.add(quiz_row)
                db.flush()

                report_row = Report(
                    user_id=owner.id,
                    quiz_result_id=quiz_row.id,
                    privacy_index=privacy_index,
                    details={
                        "fingerprint_uniqueness": uniqueness,
                        "checklist_done": checklist_done,
                        "checklist_total": 12,
                        "quest_score": score,
                        "quest_max": 20,
                        "source": "seed",
                    },
                    created_at=created_at,
                )
                db.add(report_row)

        db.commit()
        total_users = db.scalar(select(func.count(User.id))) or 0
        total_reports = db.scalar(select(func.count(Report.id))) or 0
        return int(total_users), int(total_reports)
    finally:
        db.close()


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Инициализация демо-аккаунтов и тестовых данных для облачного режима."
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Очистить старые результаты и пересоздать тестовую выборку.",
    )
    args = parser.parse_args()
    users_count, reports_count = run_seed(reset=args.reset)
    print(f"Seed завершён: пользователей={users_count}, отчётов и квестов={reports_count}")


if __name__ == "__main__":
    main()
