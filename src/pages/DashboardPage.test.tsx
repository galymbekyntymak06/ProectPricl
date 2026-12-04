import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n';
import { DashboardPage } from '@/pages/DashboardPage';
import { useAuthStore } from '@/store/useAuthStore';
import * as authApi from '@/utils/authApi';
import * as resultsApi from '@/utils/resultsApi';

describe('DashboardPage — шаг 10.3', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.getState().applySession({
      access_token: 'user-jwt-token',
      token_type: 'bearer',
      expires_in: 900,
      user: {
        id: 2,
        email: 'user@digitaltrace.org',
        display_name: 'Демо Пользователь',
        role: 'user',
        permissions: [
          'profile:read',
          'profile:change_password',
          'results:read_own',
          'results:write_own',
          'results:delete_own',
          'report:export_own',
        ],
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    });
  });

  it('загружает профиль из GET /me, 4 графика, историю и смену пароля', async () => {
    vi.spyOn(authApi, 'apiGetMe').mockResolvedValue({
      id: 2,
      email: 'user@digitaltrace.org',
      display_name: 'Демо Пользователь',
      role: 'user',
      permissions: [
        'profile:read',
        'profile:change_password',
        'results:read_own',
        'results:write_own',
        'results:delete_own',
        'report:export_own',
      ],
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    });

    vi.spyOn(resultsApi, 'apiListResults').mockResolvedValue({
      items: [
        {
          id: 101,
          user_id: 2,
          privacy_index: 76,
          details: { fingerprintScore: 72, questScore: 80, checklistScore: 75 },
          quiz_result: {
            id: 55,
            score: 80,
            level: 'protected',
            created_at: '2026-11-20T12:00:00Z',
          },
          created_at: '2026-11-20T12:00:00Z',
        },
      ],
      total: 1,
      quiz_results: [
        {
          id: 55,
          score: 80,
          level: 'protected',
          created_at: '2026-11-20T12:00:00Z',
        },
      ],
    });

    const changePwSpy = vi.spyOn(authApi, 'apiChangePassword').mockResolvedValue({
      access_token: 'rotated-jwt',
      token_type: 'bearer',
      expires_in: 900,
      user: {
        id: 2,
        email: 'user@digitaltrace.org',
        display_name: 'Демо Пользователь',
        role: 'user',
        permissions: [
          'profile:read',
          'profile:change_password',
          'results:read_own',
          'results:write_own',
          'results:delete_own',
          'report:export_own',
        ],
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    const scoreMatches = await screen.findAllByText(/76\/100/i);
    expect(scoreMatches.length).toBeGreaterThan(0);

    // Все 4 заголовка графиков отображаются
    expect(
      screen.getByText(/динамика индекса приватности|privacy index trend/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/баллы квеста безопасности|safety quest scores/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/сравнение трёх модулей|three-module comparison/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/распределение уровней|protection level distribution/i),
    ).toBeInTheDocument();

    // Открытие и отправка формы смены пароля
    fireEvent.click(
      screen.getByRole('button', { name: /сменить пароль|change password/i }),
    );
    fireEvent.change(screen.getByLabelText(/текущий пароль|current password/i), {
      target: { value: 'OldPass123!' },
    });
    fireEvent.change(screen.getByLabelText(/^новый пароль$|^new password$/i), {
      target: { value: 'NewStrong2026!' },
    });
    fireEvent.change(
      screen.getByLabelText(/повторите новый пароль|confirm new password/i),
      { target: { value: 'NewStrong2026!' } },
    );
    fireEvent.click(
      screen.getByRole('button', { name: /обновить пароль|update password/i }),
    );

    await waitFor(() => {
      expect(changePwSpy).toHaveBeenCalledWith(
        'user-jwt-token',
        'OldPass123!',
        'NewStrong2026!',
      );
    });
    expect(useAuthStore.getState().accessToken).toBe('rotated-jwt');
  });
});
