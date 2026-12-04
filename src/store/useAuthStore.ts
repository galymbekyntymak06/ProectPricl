import { create } from 'zustand';
import {
  apiLogin,
  apiLogout,
  apiRefreshSession,
  apiRegister,
  type AuthSessionResponse,
  type AuthUser,
} from '@/utils/authApi';

export type AuthStatus = 'idle' | 'checking' | 'authenticated' | 'unauthenticated';
export type SessionNotice = 'expired' | null;

// Флаг-подсказка в sessionStorage (без токенов и секретов), чтобы не вызывать /auth/refresh у анонимных гостей
const SESSION_HINT_KEY = 'privacy_cloud_session_active';

let expiryTimerId: number | null = null;
let inflightRefreshPromise: Promise<boolean> | null = null;

function clearExpiryTimer(): void {
  if (expiryTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(expiryTimerId);
    expiryTimerId = null;
  }
}

export function hasSessionHint(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.sessionStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSessionHint(active: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (active) {
      window.sessionStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      window.sessionStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Игнорируем ошибку доступа к sessionStorage
  }
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  expiresAt: number | null;
  status: AuthStatus;
  sessionNotice: SessionNotice;
  applySession: (payload: AuthSessionResponse) => void;
  setUser: (user: AuthUser) => void;
  clearSession: (notice?: SessionNotice) => void;
  clearSessionNotice: () => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (email: string, password: string) => Promise<AuthUser>;
  refreshSession: () => Promise<boolean>;
  ensureSessionChecked: () => Promise<boolean>;
  logout: () => Promise<void>;
}

/**
 * Хранилище сессии авторизации.
 * Access JWT хранится строго в оперативной памяти React/Zustand и никогда не записывается в localStorage.
 */
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  expiresAt: null,
  status: 'idle',
  sessionNotice: null,

  applySession: (payload) => {
    clearExpiryTimer();
    const expiresInMs = Math.max(10_000, payload.expires_in * 1000);
    const expiresAt = Date.now() + expiresInMs;
    writeSessionHint(true);

    set({
      user: payload.user,
      accessToken: payload.access_token,
      expiresAt,
      status: 'authenticated',
      sessionNotice: null,
    });

    if (typeof window !== 'undefined') {
      // Обновляем токен незадолго до истечения или завершаем сессию при отзыве cookie
      const refreshDelay = Math.max(5_000, expiresInMs - 15_000);
      expiryTimerId = window.setTimeout(() => {
        void get()
          .refreshSession()
          .then((ok) => {
            if (!ok) {
              get().clearSession('expired');
            }
          });
      }, refreshDelay);
    }
  },

  setUser: (user) => {
    set({ user });
  },

  clearSession: (notice = null) => {
    clearExpiryTimer();
    writeSessionHint(false);
    set({
      user: null,
      accessToken: null,
      expiresAt: null,
      status: 'unauthenticated',
      sessionNotice: notice,
    });
  },

  clearSessionNotice: () => {
    set({ sessionNotice: null });
  },

  login: async (email, password) => {
    const data = await apiLogin(email, password);
    get().applySession(data);
    return data.user;
  },

  register: async (email, password) => {
    const data = await apiRegister(email, password);
    get().applySession(data);
    return data.user;
  },

  refreshSession: async () => {
    if (inflightRefreshPromise) {
      return inflightRefreshPromise;
    }

    inflightRefreshPromise = (async () => {
      try {
        const data = await apiRefreshSession();
        get().applySession(data);
        return true;
      } catch {
        get().clearSession(get().user ? 'expired' : null);
        return false;
      } finally {
        inflightRefreshPromise = null;
      }
    })();

    return inflightRefreshPromise;
  },

  ensureSessionChecked: async () => {
    const state = get();
    if (state.status === 'authenticated' && state.accessToken) {
      return true;
    }
    if (state.status === 'unauthenticated') {
      return false;
    }
    set({ status: 'checking' });
    return get().refreshSession();
  },

  logout: async () => {
    try {
      await apiLogout();
    } catch {
      // Даже при сетевой ошибке очищаем локальную сессию в памяти
    } finally {
      get().clearSession(null);
    }
  },
}));
