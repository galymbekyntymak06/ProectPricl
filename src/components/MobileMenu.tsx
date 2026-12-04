import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useNavigate } from 'react-router-dom';
import { FileEdit, LogIn, LogOut, Moon, Shield, Sun, UserCheck, X } from 'lucide-react';
import { Can } from '@/components/Can';
import { DisplaySettingsControls } from '@/components/DisplaySettingsControls';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { NAV_ROUTES } from '@/data/navigation';
import { usePermissions } from '@/hooks/usePermissions';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Мобильное меню с поддержкой клавиши Escape и ARIA-атрибутами */
export function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const theme = useAppStore((s) => s.theme);
  const language = useAppStore((s) => s.language);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const { isAuthenticated } = usePermissions();
  const logout = useAuthStore((s) => s.logout);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleLanguageChange = (nextLang: 'ru' | 'en') => {
    setLanguage(nextLang);
    void i18n.changeLanguage(nextLang);
  };

  const handleLogout = async () => {
    await logout();
    onClose();
    navigate('/login', { replace: true });
  };

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('nav.mobileNavigation')}
    >
      <div className="fixed inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div
        id="mobile-nav-drawer"
        className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col justify-between overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
      >
        <div>
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <span className="text-base font-semibold text-[var(--text-primary)]">
              {t('app.brand')}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label={t('nav.closeMenu')}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label={t('nav.mobileNavigation')}
            className="mt-6 flex flex-col gap-1.5"
          >
            <NavLink
              to="/"
              end
              onClick={onClose}
              className={({ isActive }) =>
                `flex min-h-11 items-center rounded-lg px-3 py-2 text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              {t('nav.home')}
            </NavLink>
            {NAV_ROUTES.map((route) => (
              <NavLink
                key={route.path}
                to={route.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex min-h-11 items-center rounded-lg px-3 py-2 text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {t(route.labelKey)}
              </NavLink>
            ))}

            <div className="my-2 border-t border-[var(--border-subtle)] pt-2">
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/dashboard"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                      }`
                    }
                  >
                    <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('nav.dashboard')}</span>
                  </NavLink>
                  <Can permission="content:write">
                    <NavLink
                      to="/moderator"
                      onClick={onClose}
                      className={({ isActive }) =>
                        `mt-1 flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-colors ${
                          isActive
                            ? 'bg-[var(--accent-green-soft)] text-[var(--accent-green)]'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                        }`
                      }
                    >
                      <FileEdit className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('nav.moderator')}</span>
                    </NavLink>
                  </Can>
                  <Can anyOf={['users:read', 'stats:read']}>
                    <NavLink
                      to="/admin"
                      onClick={onClose}
                      className={({ isActive }) =>
                        `mt-1 flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-colors ${
                          isActive
                            ? 'bg-[var(--accent-violet-soft)] text-[var(--accent-violet)]'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                        }`
                      }
                    >
                      <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('nav.admin')}</span>
                    </NavLink>
                  </Can>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-base font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
                  >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('nav.logout')}</span>
                  </button>
                </>
              ) : (
                <NavLink
                  to="/login"
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                    }`
                  }
                >
                  <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('nav.login')}</span>
                </NavLink>
              )}
            </div>
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--text-secondary)]">
              {t('controls.languageLabel')}
            </span>
            <div
              className="inline-flex rounded-lg border border-[var(--border-subtle)] p-0.5"
              role="group"
              aria-label={t('controls.languageLabel')}
            >
              <button
                type="button"
                onClick={() => handleLanguageChange('ru')}
                aria-label={t('controls.switchToRu')}
                aria-pressed={language === 'ru'}
                className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                  language === 'ru'
                    ? 'bg-[var(--accent-cyan)] text-[var(--cta-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                aria-label={t('controls.switchToEn')}
                aria-pressed={language === 'en'}
                className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-[var(--accent-cyan)] text-[var(--cta-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? t('controls.switchToLight') : t('controls.switchToDark')
            }
            aria-pressed={theme === 'light'}
            className="flex min-h-11 items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
          >
            <span>
              {theme === 'dark' ? t('controls.darkTheme') : t('controls.lightTheme')}
            </span>
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[var(--accent-violet)]" aria-hidden="true" />
            )}
          </button>

          <div className="border-t border-[var(--border-subtle)] pt-3">
            <DisplaySettingsControls variant="drawer" />
          </div>

          <PWAInstallButton variant="drawer" />
        </div>
      </div>
    </div>
  );
}
