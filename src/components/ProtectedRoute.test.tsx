import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '@/i18n';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AdminPage } from '@/pages/AdminPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { LoginPage } from '@/pages/LoginPage';
import { ModeratorPage } from '@/pages/ModeratorPage';
import { useAuthStore } from '@/store/useAuthStore';
import * as authApi from '@/utils/authApi';

describe('Защита маршрутов и авторизация — шаг 9.1', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    useAuthStore.getState().clearSession(null);
    useAuthStore.setState({ status: 'idle', sessionNotice: null });
  });

  it('перенаправляет неавторизованного гостя с /admin на /login с сохранением возврата', async () => {
    vi.spyOn(authApi, 'apiRefreshSession').mockRejectedValue(
      new authApi.ApiClientError(401, 'NO_REFRESH_TOKEN', 'Сессия отсутствует'),
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /вход в облачный кабинет|sign in/i }),
    ).toBeInTheDocument();
  });

  it('показывает 403 Нет доступа для роли user на /admin', () => {
    useAuthStore.getState().applySession({
      access_token: 'mem-user-token',
      token_type: 'bearer',
      expires_in: 900,
      user: {
        id: 2,
        email: 'user@digitaltrace.org',
        role: 'user',
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: /403 нет доступа|403 forbidden/i }),
    ).toBeInTheDocument();
  });

  it('открывает /admin для роли admin и не сохраняет JWT в localStorage/sessionStorage', async () => {
    vi.spyOn(authApi, 'apiLogin').mockResolvedValue({
      access_token: 'secret-in-memory-jwt',
      token_type: 'bearer',
      expires_in: 900,
      user: {
        id: 1,
        email: 'admin@digitaltrace.org',
        role: 'admin',
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    });
    vi.spyOn(authApi, 'apiLogout').mockResolvedValue();

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    // Переключатель подсказок роли работает без перезагрузки
    const adminToggle = screen.getByRole('button', {
      name: /я администратор|i am an admin/i,
    });
    fireEvent.click(adminToggle);
    expect(adminToggle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(screen.getByLabelText(/электронная почта|email/i), {
      target: { value: 'admin@digitaltrace.org' },
    });
    fireEvent.change(screen.getByLabelText(/^пароль$|^password$/i), {
      target: { value: 'AdminDemo2026!ChangeMe' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^войти$|^sign in$/i }));

    expect(
      await screen.findByRole('heading', {
        name: /панель администратора|admin console/i,
      }),
    ).toBeInTheDocument();

    // JWT не должен попадать в браузерное хранилище
    expect(JSON.stringify(window.localStorage)).not.toContain('secret-in-memory-jwt');
    expect(JSON.stringify(window.sessionStorage)).not.toContain('secret-in-memory-jwt');

    // Кнопка «Выйти» очищает память и уводит на /login
    fireEvent.click(screen.getByRole('button', { name: /выйти|sign out/i }));
    await waitFor(() => {
      expect(useAuthStore.getState().accessToken).toBeNull();
    });
    expect(
      await screen.findByRole('heading', { name: /вход в облачный кабинет|sign in/i }),
    ).toBeInTheDocument();
  });

  it('разрешает moderator доступ к /moderator и запрещает /admin (403), а user запрещает /moderator (403)', () => {
    useAuthStore.getState().applySession({
      access_token: 'mem-user-token',
      token_type: 'bearer',
      expires_in: 900,
      user: {
        id: 2,
        email: 'user@digitaltrace.org',
        role: 'user',
        permissions: ['profile:read', 'results:read_own'],
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/moderator']}>
        <Routes>
          <Route
            path="/moderator"
            element={
              <ProtectedRoute requiredPermission="content:write">
                <ModeratorPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: /403 нет доступа|403 forbidden/i }),
    ).toBeInTheDocument();
    unmount();

    useAuthStore.getState().applySession({
      access_token: 'mem-mod-token',
      token_type: 'bearer',
      expires_in: 900,
      user: {
        id: 3,
        email: 'moderator@digitaltrace.org',
        role: 'moderator',
        permissions: ['profile:read', 'content:read', 'content:write', 'stats:read_quiz'],
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    });

    const { unmount: unmountMod } = render(
      <MemoryRouter initialEntries={['/moderator']}>
        <Routes>
          <Route
            path="/moderator"
            element={
              <ProtectedRoute requiredPermission="content:write">
                <ModeratorPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: /панель модератора|moderator console/i }),
    ).toBeInTheDocument();
    unmountMod();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin" requiredPermission="stats:read">
                <AdminPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: /403 нет доступа|403 forbidden/i }),
    ).toBeInTheDocument();
  });

  it('перенаправляет модератора после входа на /moderator и отображает переключатель 3 ролей', async () => {
    vi.spyOn(authApi, 'apiLogin').mockResolvedValue({
      access_token: 'mod-in-memory-jwt',
      token_type: 'bearer',
      expires_in: 900,
      user: {
        id: 3,
        email: 'moderator@digitaltrace.org',
        role: 'moderator',
        permissions: ['profile:read', 'content:read', 'content:write', 'stats:read_quiz'],
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/moderator"
            element={
              <ProtectedRoute requiredPermission="content:write">
                <ModeratorPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const modToggle = screen.getByRole('button', {
      name: /я модератор|i am a moderator/i,
    });
    fireEvent.click(modToggle);
    expect(modToggle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(screen.getByLabelText(/электронная почта|email/i), {
      target: { value: 'moderator@digitaltrace.org' },
    });
    fireEvent.change(screen.getByLabelText(/^пароль$|^password$/i), {
      target: { value: 'ModeratorDemo2026!ChangeMe' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^войти$|^sign in$/i }));

    expect(
      await screen.findByRole('heading', {
        name: /панель модератора|moderator console/i,
      }),
    ).toBeInTheDocument();
  });
});
