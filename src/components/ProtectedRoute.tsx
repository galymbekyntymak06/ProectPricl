import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { ForbiddenPage } from '@/pages/ForbiddenPage';
import { useAuthStore } from '@/store/useAuthStore';
import type { UserRole } from '@/utils/authApi';
import {
  checkUserAnyPermission,
  checkUserPermission,
  type Permission,
} from '@/utils/permissions';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: UserRole | readonly UserRole[];
  requiredPermission?: Permission | string;
  requiredAnyPermission?: readonly (Permission | string)[];
}

/**
 * Защищённый маршрут:
 * - неавторизованных пользователей перенаправляет на /login с сохранением обратного пути;
 * - пользователей без нужной роли или права переводит на страницу 403.
 */
export function ProtectedRoute({
  children,
  requiredRole,
  requiredPermission,
  requiredAnyPermission,
}: ProtectedRouteProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const ensureSessionChecked = useAuthStore((s) => s.ensureSessionChecked);

  useEffect(() => {
    if (status === 'idle') {
      void ensureSessionChecked();
    }
  }, [status, ensureSessionChecked]);

  if (status === 'idle' || status === 'checking') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mx-auto flex min-h-[45vh] max-w-7xl items-center justify-center px-4 py-12"
      >
        <div className="hud-panel rounded-[var(--radius-lg)] px-5 py-3 text-sm font-medium text-[var(--text-secondary)]">
          {t('auth.checkingSession')}
        </div>
      </div>
    );
  }

  if (!user || !accessToken || status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requiredRole) {
    const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!allowedRoles.includes(user.role)) {
      return <ForbiddenPage />;
    }
  }

  if (requiredPermission && !checkUserPermission(user, requiredPermission)) {
    return <ForbiddenPage />;
  }

  if (requiredAnyPermission && !checkUserAnyPermission(user, requiredAnyPermission)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}
