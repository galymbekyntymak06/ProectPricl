import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FileEdit,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Shield,
  SlidersHorizontal,
  Sun,
  UserCheck,
} from 'lucide-react';
import { DisplaySettingsControls } from '@/components/DisplaySettingsControls';
import { MobileMenu } from '@/components/MobileMenu';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { NAV_ROUTES } from '@/data/navigation';
import { usePermissions } from '@/hooks/usePermissions';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { getDefaultHomeRouteForRole } from '@/utils/permissions';

/** Верхняя панель навигации с переключателями языка, темы, настроек фона, аккаунтом и мобильным меню */
export function Header() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsContainerRef = useRef<HTMLDivElement | null>(null);

  const theme = useAppStore((s) => s.theme);
  const language = useAppStore((s) => s.language);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const { user, isAuthenticated, can } = usePermissions();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (!settingsOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        settingsContainerRef.current &&
        !settingsContainerRef.current.contains(event.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  const handleLanguageChange = (nextLang: 'ru' | 'en') => {
    setLanguage(nextLang);
    void i18n.changeLanguage(nextLang);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const accountPath = getDefaultHomeRouteForRole(user?.role);
  const accountLabel = can('stats:read')
    ? t('nav.admin')
    : can('content:write')
      ? t('nav.moderator')
      : t('nav.dashboard');

  return (
    <>
      <header className="glass-panel sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-5 lg:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-semibold tracking-tight text-[var(--text-primary)] transition-colors hover:text-[var(--accent-cyan)]"
          >
            <Shield className="h-5 w-5 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span>{t('app.brand')}</span>
          </Link>

          <nav
            aria-label={t('nav.mainNavigation')}
            className="hidden items-center gap-3 lg:flex xl:gap-5"
          >
            {NAV_ROUTES.map((route) => (
              <NavLink
                key={route.path}
                to={route.path}
                className={({ isActive }) =>
                  `relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[var(--accent-cyan)] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[var(--accent-cyan)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {t(route.labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <PWAInstallButton variant="header" />

            {isAuthenticated ? (
              <div className="hidden items-center gap-1.5 sm:inline-flex">
                <NavLink
                  to={accountPath}
                  className={({ isActive }) =>
                    `inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-[var(--accent-cyan-border)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                    }`
                  }
                >
                  {can('content:write') && !can('stats:read') ? (
                    <FileEdit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{accountLabel}</span>
                </NavLink>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  aria-label={t('nav.logout')}
                  title={t('nav.logout')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `hidden min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:inline-flex ${
                    isActive
                      ? 'border-[var(--accent-cyan-border)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                  }`
                }
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('nav.login')}</span>
              </NavLink>
            )}

            <div
              className="hidden items-center rounded-lg border border-[var(--border-subtle)] p-0.5 sm:inline-flex"
              role="group"
              aria-label={t('controls.languageLabel')}
            >
              <button
                type="button"
                onClick={() => handleLanguageChange('ru')}
                aria-label={t('controls.switchToRu')}
                aria-pressed={language === 'ru'}
                className={`min-h-8 shrink-0 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors ${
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
                className={`min-h-8 shrink-0 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-[var(--accent-cyan)] text-[var(--cta-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? t('controls.switchToLight')
                  : t('controls.switchToDark')
              }
              aria-pressed={theme === 'light'}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              ) : (
                <Moon
                  className="h-4 w-4 text-[var(--accent-violet)]"
                  aria-hidden="true"
                />
              )}
            </button>

            <div ref={settingsContainerRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-label={t('controls.openDisplaySettings')}
                aria-expanded={settingsOpen}
                aria-controls="display-settings-popover"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  settingsOpen
                    ? 'border-[var(--accent-cyan-border)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>

              {settingsOpen ? (
                <div
                  id="display-settings-popover"
                  role="region"
                  aria-label={t('controls.displaySettingsTitle')}
                  className="absolute right-0 top-12 z-50 w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl"
                >
                  <p className="mb-3 text-xs font-semibold text-[var(--text-primary)]">
                    {t('controls.displaySettingsTitle')}
                  </p>
                  <DisplaySettingsControls variant="popover" />
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t('nav.openMenu')}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <MobileMenu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
    </>
  );
}
