import type { ReactNode } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import type { UserRole } from '@/utils/authApi';
import type { Permission } from '@/utils/permissions';

interface CanProps {
  /** Требуемое одиночное право */
  permission?: Permission | string;
  /** Достаточно любого права из списка */
  anyOf?: readonly (Permission | string)[];
  /** Необходимы все права из списка */
  allOf?: readonly (Permission | string)[];
  /** Ограничение по одной или нескольким ролям */
  role?: UserRole | readonly UserRole[];
  /** Что отрендерить при отсутствии прав (по умолчанию null) */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Декларативный компонент RBAC для скрытия разделов и кнопок,
 * недоступных текущей роли (принцип наименьших привилегий в интерфейсе).
 */
export function Can({
  permission,
  anyOf,
  allOf,
  role,
  fallback = null,
  children,
}: CanProps) {
  const { isAuthenticated, can, canAny, canAll, isRole } = usePermissions();

  if (!isAuthenticated) {
    return <>{fallback}</>;
  }

  if (role && !isRole(role)) {
    return <>{fallback}</>;
  }

  if (permission && !can(permission)) {
    return <>{fallback}</>;
  }

  if (anyOf && !canAny(anyOf)) {
    return <>{fallback}</>;
  }

  if (allOf && !canAll(allOf)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
