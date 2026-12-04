"""Единый источник истины матрицы «роль → права» (RBAC) для бэкенда и фронтенда."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class Role(str, Enum):
    """Роли пользователей системы."""

    USER = "user"
    MODERATOR = "moderator"
    ADMIN = "admin"


@dataclass(frozen=True)
class PermissionMeta:
    """Метаданные права для документирования и матрицы ролей."""

    code: str
    group: str
    label_ru: str
    label_en: str


PERMISSION_CATALOG: tuple[PermissionMeta, ...] = (
    # Личный кабинет и собственные данные (user)
    PermissionMeta(
        code="profile:read",
        group="profile",
        label_ru="Просмотр своего профиля и списка прав",
        label_en="Read own profile and permissions",
    ),
    PermissionMeta(
        code="profile:change_password",
        group="profile",
        label_ru="Смена собственного пароля",
        label_en="Change own password",
    ),
    PermissionMeta(
        code="results:read_own",
        group="results",
        label_ru="Просмотр своих результатов квеста и отчётов",
        label_en="Read own quiz results and reports",
    ),
    PermissionMeta(
        code="results:write_own",
        group="results",
        label_ru="Сохранение и обновление своих результатов",
        label_en="Create and update own results",
    ),
    PermissionMeta(
        code="results:delete_own",
        group="results",
        label_ru="Удаление своих отчётов и всех своих данных",
        label_en="Delete own reports and account data",
    ),
    PermissionMeta(
        code="report:export_own",
        group="results",
        label_ru="Печать и экспорт в PDF только своего отчёта",
        label_en="Print and export own report to PDF",
    ),
    # Модерация контента и статистика квеста (moderator)
    PermissionMeta(
        code="content:read",
        group="content",
        label_ru="Просмотр черновиков и структуры материалов",
        label_en="Read content drafts and moderation list",
    ),
    PermissionMeta(
        code="content:write",
        group="content",
        label_ru="CRUD вопросов, чек-листа, прав, источников и публикация",
        label_en="Manage quiz, checklist, rights and sources content",
    ),
    PermissionMeta(
        code="stats:read_quiz",
        group="stats",
        label_ru="Просмотр обезличенной статистики квеста",
        label_en="Read anonymized quest statistics",
    ),
    # Администрирование, аудит, экспорт и безопасность (admin)
    PermissionMeta(
        code="stats:read",
        group="stats",
        label_ru="Полная агрегированная статистика и KPI",
        label_en="Read full aggregate KPIs and charts",
    ),
    PermissionMeta(
        code="users:read",
        group="users",
        label_ru="Просмотр списка, поиск и фильтрация пользователей",
        label_en="List, search and filter users",
    ),
    PermissionMeta(
        code="users:update_role",
        group="users",
        label_ru="Смена роли пользователей",
        label_en="Update user role",
    ),
    PermissionMeta(
        code="users:block",
        group="users",
        label_ru="Блокировка и разблокировка учётных записей",
        label_en="Block and unblock user accounts",
    ),
    PermissionMeta(
        code="users:delete",
        group="users",
        label_ru="Удаление учётных записей пользователей",
        label_en="Delete user accounts",
    ),
    PermissionMeta(
        code="users:reset_password",
        group="users",
        label_ru="Выпуск одноразового токена сброса пароля",
        label_en="Issue single-use password reset token",
    ),
    PermissionMeta(
        code="users:revoke_sessions",
        group="users",
        label_ru="Принудительный отзыв сессий пользователя",
        label_en="Revoke active user sessions",
    ),
    PermissionMeta(
        code="audit:read",
        group="audit",
        label_ru="Просмотр и фильтрация журнала аудита (только чтение)",
        label_en="Read and filter immutable audit log",
    ),
    PermissionMeta(
        code="export:run",
        group="export",
        label_ru="Экспорт и печать сводок, пользователей и аудита (PDF/CSV/XLSX)",
        label_en="Export and print reports, users and audit log",
    ),
    PermissionMeta(
        code="settings:read",
        group="settings",
        label_ru="Просмотр настроек безопасности и лимитов",
        label_en="Read security settings and rate limits",
    ),
    PermissionMeta(
        code="settings:write",
        group="settings",
        label_ru="Изменение лимитов входа/экспорта и регистрации",
        label_en="Update security limits and registration toggle",
    ),
    PermissionMeta(
        code="permissions:read",
        group="permissions",
        label_ru="Просмотр матрицы «роль × право»",
        label_en="Read role-to-permission matrix",
    ),
)

ALL_PERMISSIONS: tuple[str, ...] = tuple(item.code for item in PERMISSION_CATALOG)

_USER_PERMISSIONS: frozenset[str] = frozenset(
    {
        "profile:read",
        "profile:change_password",
        "results:read_own",
        "results:write_own",
        "results:delete_own",
        "report:export_own",
    }
)

_MODERATOR_PERMISSIONS: frozenset[str] = _USER_PERMISSIONS | frozenset(
    {
        "content:read",
        "content:write",
        "stats:read_quiz",
    }
)

_ADMIN_PERMISSIONS: frozenset[str] = _MODERATOR_PERMISSIONS | frozenset(
    {
        "stats:read",
        "users:read",
        "users:update_role",
        "users:block",
        "users:delete",
        "users:reset_password",
        "users:revoke_sessions",
        "audit:read",
        "export:run",
        "settings:read",
        "settings:write",
        "permissions:read",
    }
)

ROLE_PERMISSIONS: dict[str, frozenset[str]] = {
    Role.USER.value: _USER_PERMISSIONS,
    Role.MODERATOR.value: _MODERATOR_PERMISSIONS,
    Role.ADMIN.value: _ADMIN_PERMISSIONS,
}

# Порядок отображения ролей по возрастанию привилегий
ROLE_HIERARCHY: tuple[str, ...] = (
    Role.USER.value,
    Role.MODERATOR.value,
    Role.ADMIN.value,
)


def is_valid_role(role: str) -> bool:
    """Проверяет, является ли строка допустимой ролью."""
    return role in ROLE_PERMISSIONS


def get_permissions_for_role(role: str) -> list[str]:
    """Возвращает отсортированный список прав для роли (или пустой список)."""
    perms = ROLE_PERMISSIONS.get(role)
    if perms is None:
        return []
    return [code for code in ALL_PERMISSIONS if code in perms]


def has_permission(role: str, permission: str) -> bool:
    """Проверяет наличие указанного права у роли."""
    perms = ROLE_PERMISSIONS.get(role)
    if perms is None:
        return False
    return permission in perms


def get_permission_matrix() -> dict[str, list[str]]:
    """Возвращает полную матрицу «роль → список прав»."""
    return {
        role_name: get_permissions_for_role(role_name)
        for role_name in ROLE_HIERARCHY
    }
