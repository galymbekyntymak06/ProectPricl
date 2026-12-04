import { create } from 'zustand';
import type { BackgroundIntensity } from '@/components/background/config';

export type ThemeMode = 'dark' | 'light';
export type LanguageCode = 'ru' | 'en';

export const THEME_STORAGE_KEY = 'privacy_twin_theme';
export const LANG_STORAGE_KEY = 'privacy_twin_lang';
export const ANIMATIONS_STORAGE_KEY = 'privacy_twin_animations_enabled';
export const BG_INTENSITY_STORAGE_KEY = 'privacy_twin_bg_intensity';

/** Безопасное чтение значения из localStorage */
export function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'dark';
  }
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Безопасное чтение языка из localStorage */
export function readStoredLanguage(): LanguageCode {
  if (typeof window === 'undefined') {
    return 'ru';
  }
  try {
    const value = window.localStorage.getItem(LANG_STORAGE_KEY);
    return value === 'en' ? 'en' : 'ru';
  } catch {
    return 'ru';
  }
}

/** Безопасное чтение флага включения анимаций из localStorage */
export function readStoredAnimationsEnabled(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  try {
    const value = window.localStorage.getItem(ANIMATIONS_STORAGE_KEY);
    return value !== 'false';
  } catch {
    return true;
  }
}

/** Безопасное чтение ручной интенсивности фона из localStorage (null = авторежим) */
export function readStoredBackgroundIntensity(): BackgroundIntensity | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const value = window.localStorage.getItem(BG_INTENSITY_STORAGE_KEY);
    if (value === 'off' || value === 'light' || value === 'full') {
      return value;
    }
    return null;
  } catch {
    return null;
  }
}

/** Применение класса темы к корневому элементу html */
export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
  }
}

/** Применение атрибута языка к элементу html */
export function applyLanguageToDocument(language: LanguageCode): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.lang = language;
}

/** Синхронизация флага пользовательских анимаций с атрибутом html[data-animations] */
export function applyAnimationsToDocument(enabled: boolean): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.dataset.animations = enabled ? 'on' : 'off';
}

interface AppState {
  theme: ThemeMode;
  language: LanguageCode;
  animationsEnabled: boolean;
  backgroundIntensity: BackgroundIntensity | null;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLanguage: (language: LanguageCode) => void;
  setAnimationsEnabled: (enabled: boolean) => void;
  toggleAnimations: () => void;
  setBackgroundIntensity: (intensity: BackgroundIntensity) => void;
  resetBackgroundIntensityAuto: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: readStoredTheme(),
  language: readStoredLanguage(),
  animationsEnabled: readStoredAnimationsEnabled(),
  backgroundIntensity: readStoredBackgroundIntensity(),
  setTheme: (theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Игнорируем ошибку доступа к хранилищу в приватном режиме
    }
    applyThemeToDocument(theme);
    set({ theme });
  },
  toggleTheme: () => {
    const nextTheme: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(nextTheme);
  },
  setLanguage: (language) => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Игнорируем ошибку доступа к хранилищу
    }
    applyLanguageToDocument(language);
    set({ language });
  },
  setAnimationsEnabled: (enabled) => {
    try {
      window.localStorage.setItem(ANIMATIONS_STORAGE_KEY, String(enabled));
    } catch {
      // Игнорируем ошибку доступа к хранилищу
    }
    applyAnimationsToDocument(enabled);
    set({ animationsEnabled: enabled });
  },
  toggleAnimations: () => {
    get().setAnimationsEnabled(!get().animationsEnabled);
  },
  setBackgroundIntensity: (intensity) => {
    try {
      window.localStorage.setItem(BG_INTENSITY_STORAGE_KEY, intensity);
    } catch {
      // Игнорируем ошибку доступа к хранилищу
    }
    set({ backgroundIntensity: intensity });
  },
  resetBackgroundIntensityAuto: () => {
    try {
      window.localStorage.removeItem(BG_INTENSITY_STORAGE_KEY);
    } catch {
      // Игнорируем ошибку доступа к хранилищу
    }
    set({ backgroundIntensity: null });
  },
}));
