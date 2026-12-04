# Бэкенд опционального «облачного режима» («Цифровой след»)

Серверная часть на **Python 3.11 + FastAPI + SQLAlchemy (SQLite)** для необязательного сохранения результатов квеста безопасности и отчётов приватности.  
По умолчанию веб-приложение продолжает работать полностью локально в браузере; отправка данных на сервер возможна только после явного согласия пользователя.

---

## Структура папки `backend/`

```text
backend/
  .env.example          # Шаблон переменных окружения (без реальных секретов)
  README.md             # Инструкция по установке, запуску и API
  requirements.txt      # Зависимости Python 3.11
  seed.py               # Генератор демо-аккаунтов (admin/user) и 75 записей
  app/
    __init__.py
    core/
      __init__.py
      permissions.py    # Единая матрица «роль → права» (user, moderator, admin)
    config.py           # Настройки CORS, БД и JWT из переменных окружения
    database.py         # SQLAlchemy Engine (SQLite + PRAGMA foreign_keys=ON), миграции, init_db
    errors.py           # Единый JSON-формат ошибок (400 / 401 / 403 / 404 / 409 / 429 / 500)
    logging_config.py   # Логирование с фильтрацией токенов и паролей
    main.py             # Фабрика FastAPI, middleware безопасности и маршруты
    models.py           # ORM-модели User, QuizResult, Report, AuditLog, SecuritySettings, Content*
    schemas.py          # Pydantic v2 схемы валидации запросов и ответов
    security.py         # Хеширование паролей (bcrypt), JWT, httpOnly refresh cookie, require_permission
    routers/
      auth.py           # POST /auth/register, /auth/login, /auth/refresh, /auth/logout
      results.py        # GET/POST /results, GET/PUT/DELETE /results/{id}
      users.py          # GET /me (с permissions), DELETE /me
      admin.py          # GET /admin/stats (require_permission("stats:read"))
```

---

## Установка и локальный запуск

Выполните команды из корня проекта или из папки `backend`:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

При необходимости создайте локальный `.env` на основе `.env.example` (в продакшене обязательно задайте стойкий `JWT_SECRET_KEY` и реальный `CORS_ORIGINS`):

```bash
cp .env.example .env
```

Заполнение демонстрационной базы данных (идемпотентный seed для `admin`, `user` и 75 записей квестов/отчётов из `.env` / `.env.example`):

```bash
python seed.py
```

Запуск сервера разработки (порт `8001` совпадает с Vite-прокси `/api` -> `http://127.0.0.1:8001`):

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

После запуска доступны:
- Проверка работоспособности: `GET http://127.0.0.1:8001/health`
- Интерактивная документация Swagger UI: `http://127.0.0.1:8001/docs`
- Схема OpenAPI JSON: `http://127.0.0.1:8001/openapi.json`

---

## Модели данных (SQLite)

| Таблица | Поля | Описание |
| --- | --- | --- |
| `users` | `id`, `email`, `display_name`, `password_hash`, `role` (`user`/`moderator`/`admin`), `is_active`, `failed_login_attempts`, `locked_until`, `token_version`, `last_login_at`, `created_at` | Учётные записи, роли и защита от перебора |
| `quiz_results` | `id`, `user_id` (FK CASCADE), `score`, `level`, `created_at` | Сохранённые баллы и уровень квеста |
| `reports` | `id`, `user_id` (FK CASCADE), `quiz_result_id` (FK SET NULL), `privacy_index`, `details` (JSON), `created_at` | Сводный отчёт индекса приватности |
| `audit_logs` | `id`, `actor_user_id`, `actor_email`, `actor_role`, `target_user_id`, `target_label`, `action`, `details`, `ip_truncated`, `result`, `created_at` | Неизменяемый журнал аудита (только чтение и добавление) |
| `security_settings` | `id`, `max_failed_login_attempts`, `login_lockout_minutes`, `exports_per_minute`, `registration_enabled`, `updated_at` | Настройки безопасности и лимитов |
| `content_questions`, `content_checklist_items`, `content_articles` | `id`, `slug`, `title_ru`/`title_en`, `is_published`, `sort_order`, `updated_at` | Материалы модерации квеста, чек-листа и справочника |

---

## Эндпоинты REST API

| Метод и путь | Доступ | Коды ответов | Назначение |
| --- | --- | --- | --- |
| `GET /health` | Публичный | `200` | Проверка состояния сервиса |
| `POST /auth/register` | Публичный | `201`, `400` | Регистрация пользователя (`role=user`), выдача access JWT и `httpOnly` refresh cookie |
| `POST /auth/login` | Публичный | `200`, `400`, `401`, `429` | Авторизация по email и паролю (блокировка на 15 мин после 5 ошибок), выдача access JWT и `httpOnly` refresh cookie |
| `POST /auth/refresh` | `httpOnly` cookie + CSRF (`Origin`/`X-Requested-With`) | `200`, `401`, `403` | Продление access JWT без хранения токенов в `localStorage` |
| `POST /auth/logout` | Cookie / авторизованная сессия | `204`, `403` | Очистка `httpOnly` refresh cookie и отзыв `token_version` |
| `GET /results` | Bearer JWT | `200`, `401` | Список отчётов и результатов квеста текущего пользователя |
| `POST /results` | Bearer JWT | `201`, `400`, `401` | Сохранение нового отчёта и (опционально) результата квеста |
| `GET /results/{id}` | Bearer JWT (владелец) | `200`, `400`, `401`, `403`, `404` | Получение конкретной записи пользователя |
| `PUT /results/{id}` | Bearer JWT (владелец) | `200`, `400`, `401`, `403`, `404` | Обновление отчёта / баллов квеста |
| `DELETE /results/{id}` | Bearer JWT (владелец) | `204`, `400`, `401`, `403`, `404` | Удаление конкретной записи |
| `GET /me` | Bearer JWT | `200`, `401` | Данные профиля текущего пользователя (без `password_hash`) |
| `DELETE /me` | Bearer JWT | `204`, `401` | Полное удаление аккаунта и всех связанных записей |
| `GET /admin/stats` | Bearer JWT (`admin`) | `200`, `401`, `403` | Обезличенные агрегированные метрики без персональных данных |

---

## Принципы безопасности

- Пароли хешируются с уникальной солью через **bcrypt** (`rounds=12`) и никогда не возвращаются в ответах или логах.
- Слабые и слишком короткие пароли (`< 8` символов, словарные комбинации) отклоняются со статусом `400`.
- После 5 неудачных попыток входа аккаунт блокируется на 15 минут (`429 TOO_MANY_REQUESTS`), а при выходе инкрементируется `token_version` и отзываются ранее выданные токены.
- Refresh-токен хранится в `httpOnly` cookie (`SameSite=Lax`) с проверкой заголовков `Origin` / `X-Requested-With`, а access JWT держится на клиенте исключительно в памяти React/Zustand.
- Все ошибки валидации, авторизации и БД возвращаются в едином формате `{"error": {"code", "message", "details?"}}` без стектрейсов.
- Роль пользователя при регистрации всегда выставляется на сервере как `user` (попытка передать лишние поля отклоняется `extra="forbid"`).
- CORS ограничен явным списком `CORS_ORIGINS` (`allow_credentials=True`).
