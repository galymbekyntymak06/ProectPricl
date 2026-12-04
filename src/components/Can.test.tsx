import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Can } from '@/components/Can';
import { useAuthStore } from '@/store/useAuthStore';
import type { UserRole } from '@/utils/authApi';

function setAuthenticatedUser(role: UserRole, permissions: string[]) {
  useAuthStore.getState().applySession({
    access_token: `token-${role}`,
    token_type: 'bearer',
    expires_in: 900,
    user: {
      id: 10,
      email: `${role}@digitaltrace.org`,
      role,
      permissions,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    },
  });
}

describe('Компонент <Can> — скрытие недоступных разделов по RBAC', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    useAuthStore.getState().clearSession(null);
    useAuthStore.setState({ status: 'idle', sessionNotice: null });
  });

  it('скрывает защищённый блок для неавторизованного пользователя и показывает fallback', () => {
    render(
      <Can permission="content:write" fallback={<span>Нет доступа</span>}>
        <button type="button">Редактировать квест</button>
      </Can>,
    );

    expect(screen.queryByRole('button', { name: 'Редактировать квест' })).toBeNull();
    expect(screen.getByText('Нет доступа')).toBeInTheDocument();
  });

  it('показывает блок модератора при наличии content:write и скрывает админский при отсутствии users:read', () => {
    setAuthenticatedUser('moderator', ['profile:read', 'content:read', 'content:write']);

    render(
      <div>
        <Can permission="content:write">
          <button type="button">Панель контента</button>
        </Can>
        <Can permission="users:read">
          <button type="button">Управление пользователями</button>
        </Can>
      </div>,
    );

    expect(screen.getByRole('button', { name: 'Панель контента' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Управление пользователями' }),
    ).toBeNull();
  });

  it('проверяет anyOf, allOf и role корректно', () => {
    setAuthenticatedUser('admin', [
      'users:read',
      'audit:read',
      'settings:read',
      'settings:write',
    ]);

    render(
      <div>
        <Can anyOf={['content:write', 'audit:read']}>
          <span>Журнал доступен</span>
        </Can>
        <Can allOf={['settings:read', 'settings:write']}>
          <span>Настройки доступны</span>
        </Can>
        <Can role={['user', 'moderator']}>
          <span>Только для не-админов</span>
        </Can>
      </div>,
    );

    expect(screen.getByText('Журнал доступен')).toBeInTheDocument();
    expect(screen.getByText('Настройки доступны')).toBeInTheDocument();
    expect(screen.queryByText('Только для не-админов')).toBeNull();
  });
});
