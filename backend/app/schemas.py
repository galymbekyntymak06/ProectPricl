"""Pydantic-схемы запросов и ответов API."""

from __future__ import annotations

import json
import re
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

COMMON_WEAK_PASSWORDS = frozenset(
    {
        "12345678",
        "123456789",
        "1234567890",
        "password",
        "password1",
        "password123",
        "qwerty123",
        "qwertyui",
        "admin123",
        "letmein1",
        "iloveyou",
        "11111111",
        "00000000",
        "abc12345",
        "passw0rd",
    }
)

_HAS_LETTER_RE = re.compile(r"[A-Za-zА-Яа-яЁё]")
_HAS_DIGIT_RE = re.compile(r"\d")


def _validate_strong_password(value: str) -> str:
    if not value or not value.strip():
        raise ValueError("Пароль не может быть пустым.")
    if len(value) < 8:
        raise ValueError("Пароль должен содержать минимум 8 символов.")
    if len(value.encode("utf-8")) > 72:
        raise ValueError("Пароль не должен превышать 72 байта.")
    lowered = value.strip().lower()
    if lowered in COMMON_WEAK_PASSWORDS:
        raise ValueError("Этот пароль слишком простой и часто встречается в утечках.")
    if len(set(lowered)) < 4:
        raise ValueError("Используйте более разнообразный набор символов в пароле.")
    if len(value) < 12 and (
        not _HAS_LETTER_RE.search(value) or not _HAS_DIGIT_RE.search(value)
    ):
        raise ValueError(
            "Пароль короче 12 символов должен содержать хотя бы одну букву и одну цифру."
        )
    return value


class RegisterRequest(BaseModel):
    """Запрос регистрации нового пользователя (роль всегда задаётся на сервере)."""

    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        return _validate_strong_password(value)


class LoginRequest(BaseModel):
    """Запрос входа пользователя для получения JWT-токена."""

    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def check_non_empty(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Введите пароль.")
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Некорректная длина пароля.")
        return value


class UserPublic(BaseModel):
    """Публичное представление пользователя без password_hash и секретных токенов."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    display_name: str | None = None
    role: str
    is_active: bool = True
    permissions: list[str] = Field(default_factory=list)
    last_login_at: datetime | None = None
    created_at: datetime


class AuthResponse(BaseModel):
    """Ответ успешной регистрации или входа с bearer-токеном."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int
    user: UserPublic


class ProfileUpdateRequest(BaseModel):
    """Запрос на обновление отображаемого имени в своём профиле (/me)."""

    model_config = ConfigDict(extra="forbid")

    display_name: str | None = Field(default=None, max_length=120)

    @field_validator("display_name")
    @classmethod
    def clean_display_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        return trimmed or None


class ChangePasswordRequest(BaseModel):
    """Запрос смены собственного пароля с проверкой текущего пароля."""

    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(min_length=1, max_length=72)
    new_password: str = Field(min_length=8, max_length=72)

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, value: str) -> str:
        return _validate_strong_password(value)


class QuizResultOut(BaseModel):
    """Сохранённый результат квеста безопасности."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    score: int
    level: str
    created_at: datetime


class ResultCreateRequest(BaseModel):
    """Запрос на сохранение отчёта приватности и (опционально) результата квеста."""

    model_config = ConfigDict(extra="forbid")

    privacy_index: int | None = Field(default=None, ge=0, le=100)
    score: int | None = Field(default=None, ge=0, le=100)
    level: Literal["beginner", "cautious", "protected"] | None = None
    details: dict[str, Any] = Field(default_factory=dict)

    @field_validator("details")
    @classmethod
    def validate_details_size(cls, value: dict[str, Any]) -> dict[str, Any]:
        if len(value) > 50:
            raise ValueError("Слишком много полей в объекте details (максимум 50).")
        serialized = json.dumps(value, ensure_ascii=False)
        if len(serialized.encode("utf-8")) > 16384:
            raise ValueError("Размер поля details не должен превышать 16 КБ.")
        return value

    @model_validator(mode="after")
    def ensure_meaningful_payload(self) -> ResultCreateRequest:
        has_quiz = self.score is not None or self.level is not None
        if has_quiz and (self.score is None or self.level is None):
            raise ValueError(
                "Для сохранения результата квеста укажите оба поля: score и level."
            )
        if self.privacy_index is None and not has_quiz:
            raise ValueError(
                "Укажите privacy_index (0–100) или пару полей квеста (score и level)."
            )
        return self


class ResultUpdateRequest(BaseModel):
    """Запрос на обновление сохранённого результата по ID."""

    model_config = ConfigDict(extra="forbid")

    privacy_index: int | None = Field(default=None, ge=0, le=100)
    score: int | None = Field(default=None, ge=0, le=100)
    level: Literal["beginner", "cautious", "protected"] | None = None
    details: dict[str, Any] | None = None

    @field_validator("details")
    @classmethod
    def validate_details_size(cls, value: dict[str, Any] | None) -> dict[str, Any] | None:
        if value is None:
            return None
        if len(value) > 50:
            raise ValueError("Слишком много полей в объекте details (максимум 50).")
        serialized = json.dumps(value, ensure_ascii=False)
        if len(serialized.encode("utf-8")) > 16384:
            raise ValueError("Размер поля details не должен превышать 16 КБ.")
        return value

    @model_validator(mode="after")
    def ensure_at_least_one_field(self) -> ResultUpdateRequest:
        has_quiz_pair = self.score is not None or self.level is not None
        if has_quiz_pair and (self.score is None or self.level is None):
            raise ValueError(
                "Для обновления результата квеста передайте оба поля: score и level."
            )
        if self.privacy_index is None and not has_quiz_pair and self.details is None:
            raise ValueError("Передайте хотя бы одно поле для обновления.")
        return self


class ResultOut(BaseModel):
    """Единое представление сохранённой записи отчёта и связанного квеста."""

    id: int
    user_id: int
    privacy_index: int
    details: dict[str, Any]
    quiz_result: QuizResultOut | None = None
    created_at: datetime


class ResultsListResponse(BaseModel):
    """Список сохранённых записей пользователя."""

    items: list[ResultOut]
    total: int
    quiz_results: list[QuizResultOut]


class AdminStatsResponse(BaseModel):
    """Обезличенная агрегированная статистика для администратора."""

    total_users: int
    total_quiz_results: int
    total_reports: int
    average_privacy_index: float
    average_quiz_score: float
    quiz_levels_distribution: dict[str, int]


class ToolFeatureFlagOut(BaseModel):
    """Состояние feature-флага конкретного инструмента."""

    model_config = ConfigDict(from_attributes=True)

    tool_id: str
    enabled: bool
    updated_at: datetime | None = None


class ToolFlagsPublicResponse(BaseModel):
    """Публичная карта включённых инструментов /tools."""

    flags: dict[str, bool]
    items: list[ToolFeatureFlagOut]


class ToolFlagUpdateRequest(BaseModel):
    """Запрос администратора на переключение доступности инструмента."""

    model_config = ConfigDict(extra="forbid")

    enabled: bool


class ToolUsageRecordResponse(BaseModel):
    """Подтверждение фиксации обезличенного факта использования инструмента."""

    tool_id: str
    recorded: bool
    usage_count: int


class ToolUsageStatOut(BaseModel):
    """Обезличенная статистика запусков одного инструмента."""

    tool_id: str
    enabled: bool
    usage_count: int
    last_used_at: datetime | None = None


class AdminToolStatsResponse(BaseModel):
    """Сводная статистика использования инструментов для администратора."""

    items: list[ToolUsageStatOut]
    total_usages: int

