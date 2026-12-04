import type { AuthUser, UserRole } from '@/utils/authApi';

/** Полный перечень прав RBAC (синхронизирован с backend/app/core/permissions.py) */
export type Permission =
  | 'profile:read'
  | 'profile:change_password'
  | 'results:read_own'
  | 'results:write_own'
  | 'results:delete_own'
  | 'report:export_own'
  | 'content:read'
  | 'content:write'
  | 'stats:read_quiz'
  | 'stats:read'
  | 'users:read'
  | 'users:update_role'
  | 'users:block'
  | 'users:delete'
  | 'users:reset_password'
  | 'users:revoke_sessions'
  | 'audit:read'
  | 'export:run'
  | 'settings:read'
  | 'settings:write'
  | 'permissions:read';

const USER_FALLBACK_PERMISSIONS: readonly Permission[] = [
  'profile:read',
  'profile:change_password',
  'results:read_own',
  'results:write_own',
  'results:delete_own',
  'report:export_own',
];

const MODERATOR_FALLBACK_PERMISSIONS: readonly Permission[] = [
  ...USER_FALLBACK_PERMISSIONS,
  'content:read',
  'content:write',
  'stats:read_quiz',
];

const ADMIN_FALLBACK_PERMISSIONS: readonly Permission[] = [
  ...MODERATOR_FALLBACK_PERMISSIONS,
  'stats:read',
  'users:read',
  'users:update_role',
  'users:block',
  'users:delete',
  'users:reset_password',
  'users:revoke_sessions',
  'audit:read',
  'export:run',
  'settings:read',
  'settings:write',
  'permissions:read',
];

const ROLE_FALLBACK_MAP: Record<UserRole, readonly Permission[]> = {
  user: USER_FALLBACK_PERMISSIONS,
  moderator: MODERATOR_FALLBACK_PERMISSIONS,
  admin: ADMIN_FALLBACK_PERMISSIONS,
};

/**
 * Возвращает список прав пользователя.
 * Если сервер передал user.permissions (через /me или /auth/*), используется именно он;
 * иначе используется локальный справочник по роли для совместимости с тестами.
 */
export function resolveUserPermissions(user: AuthUser | null | undefined): string[] {
  if (!user) {
    return [];
  }
  if (Array.isArray(user.permissions)) {
    return user.permissions;
  }
  return [...(ROLE_FALLBACK_MAP[user.role] ?? [])];
}

/** Проверяет наличие конкретного права у пользователя */
export function checkUserPermission(
  user: AuthUser | null | undefined,
  permission: Permission | string,
): boolean {
  if (!user) {
    return false;
  }
  return resolveUserPermissions(user).includes(permission);
}

/** Проверяет наличие хотя бы одного из перечисленных прав */
export function checkUserAnyPermission(
  user: AuthUser | null | undefined,
  permissions: readonly (Permission | string)[],
): boolean {
  if (!user || permissions.length === 0) {
    return false;
  }
  const granted = new Set(resolveUserPermissions(user));
  return permissions.some((perm) => granted.has(perm));
}

/** Проверяет наличие всех перечисленных прав */
export function checkUserAllPermissions(
  user: AuthUser | null | undefined,
  permissions: readonly (Permission | string)[],
): boolean {
  if (!user || permissions.length === 0) {
    return false;
  }
  const granted = new Set(resolveUserPermissions(user));
  return permissions.every((perm) => granted.has(perm));
}

/** Стартовый защищённый маршрут в зависимости от роли пользователя */
export function getDefaultHomeRouteForRole(role: UserRole | null | undefined): string {
  if (role === 'admin') {
    return '/admin';
  }
  if (role === 'moderator') {
    return '/moderator';
  }
  return '/dashboard';
}
