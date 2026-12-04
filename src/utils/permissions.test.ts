import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/utils/authApi';
import {
  checkUserAllPermissions,
  checkUserAnyPermission,
  checkUserPermission,
  getDefaultHomeRouteForRole,
  resolveUserPermissions,
} from '@/utils/permissions';

function buildUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 1,
    email: 'test@digitaltrace.org',
    role: 'user',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('permissions utility (шаг 10.2)', () => {
  it('возвращает пустые права для неавторизованного пользователя', () => {
    expect(resolveUserPermissions(null)).toEqual([]);
    expect(checkUserPermission(null, 'profile:read')).toBe(false);
    expect(checkUserAnyPermission(undefined, ['profile:read'])).toBe(false);
    expect(checkUserAllPermissions(null, ['profile:read'])).toBe(false);
  });

  it('доверяет серверному массиву user.permissions, когда он передан', () => {
    const restrictedModerator = buildUser({
      role: 'moderator',
      permissions: ['content:read', 'stats:read_quiz'],
    });

    expect(checkUserPermission(restrictedModerator, 'content:read')).toBe(true);
    expect(checkUserPermission(restrictedModerator, 'content:write')).toBe(false);
    expect(
      checkUserAnyPermission(restrictedModerator, ['users:delete', 'stats:read_quiz']),
    ).toBe(true);
    expect(
      checkUserAllPermissions(restrictedModerator, ['content:read', 'content:write']),
    ).toBe(false);
  });

  it('возвращает корректный стартовый маршрут для каждой из трёх ролей', () => {
    expect(getDefaultHomeRouteForRole('user')).toBe('/dashboard');
    expect(getDefaultHomeRouteForRole('moderator')).toBe('/moderator');
    expect(getDefaultHomeRouteForRole('admin')).toBe('/admin');
    expect(getDefaultHomeRouteForRole(null)).toBe('/dashboard');
  });
});
