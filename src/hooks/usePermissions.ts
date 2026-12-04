import { useMemo } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import type { UserRole } from '@/utils/authApi';
import {
  checkUserAllPermissions,
  checkUserAnyPermission,
  checkUserPermission,
  resolveUserPermissions,
  type Permission,
} from '@/utils/permissions';

/**
 * React-хук для проверки ролей и гранулярных прав (permissions),
 * полученных от сервера через /auth/* и /me.
 */
export function usePermissions() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);

  return useMemo(() => {
    const isAuthenticated = Boolean(user && accessToken);
    const activeUser = isAuthenticated ? user : null;
    const permissions = resolveUserPermissions(activeUser);

    return {
      user: activeUser,
      role: activeUser?.role ?? null,
      permissions,
      isAuthenticated,
      can: (permission: Permission | string) =>
        checkUserPermission(activeUser, permission),
      canAny: (list: readonly (Permission | string)[]) =>
        checkUserAnyPermission(activeUser, list),
      canAll: (list: readonly (Permission | string)[]) =>
        checkUserAllPermissions(activeUser, list),
      isRole: (allowed: UserRole | readonly UserRole[]) => {
        if (!activeUser) {
          return false;
        }
        return Array.isArray(allowed)
          ? allowed.includes(activeUser.role)
          : activeUser.role === allowed;
      },
    };
  }, [user, accessToken]);
}
