import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  FileEdit,
  Info,
  KeyRound,
  Lock,
  Shield,
  UserCheck,
} from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { useAuthStore } from '@/store/useAuthStore';
import { ApiClientError, type UserRole } from '@/utils/authApi';
import { getDefaultHomeRouteForRole } from '@/utils/permissions';

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

function getSafeReturnPath(state: LocationState | null, role: UserRole): string {
  const rawPath = state?.from?.pathname;
  if (
    typeof rawPath === 'string' &&
    rawPath.startsWith('/') &&
    !rawPath.startsWith('//') &&
    rawPath !== '/login' &&
    rawPath !== '/register'
  ) {
    const rawSearch = typeof state?.from?.search === 'string' ? state.from.search : '';
    return `${rawPath}${rawSearch}`;
  }
  return getDefaultHomeRouteForRole(role);
}

/** Единая страница входа с переключателем подсказок роли «Пользователь / Модератор / Администратор» */
export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LocationState | null) ?? null;

  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const sessionNotice = useAuthStore((s) => s.sessionNotice);
  const clearSessionNotice = useAuthStore((s) => s.clearSessionNotice);
  const login = useAuthStore((s) => s.login);

  const [roleHint, setRoleHint] = useState<UserRole>(() => {
    const requestedPath = locationState?.from?.pathname ?? '';
    if (requestedPath.startsWith('/admin')) {
      return 'admin';
    }
    if (requestedPath.startsWith('/moderator')) {
      return 'moderator';
    }
    return 'user';
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user && accessToken) {
      navigate(getSafeReturnPath(locationState, user.role), { replace: true });
    }
  }, [user, accessToken, navigate, locationState]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    clearSessionNotice();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password.trim()) {
      setErrorMessage(t('auth.errors.emptyFields'));
      return;
    }

    setSubmitting(true);
    try {
      const authenticatedUser = await login(trimmedEmail, password);
      const target = getSafeReturnPath(locationState, authenticatedUser.role);
      navigate(target, { replace: true });
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(t('auth.errors.unexpected'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl px-[var(--space-4)] py-[var(--space-10)] sm:px-[var(--space-6)] lg:py-[var(--space-12)]">
      <div className="mb-[var(--space-6)] space-y-[var(--space-3)]">
        <StatusBadge
          tone="cyan"
          icon={<Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        >
          {t('auth.cloudOptionalBadge')}
        </StatusBadge>
        <h1
          className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          style={{ textWrap: 'balance' }}
        >
          {t('auth.login.title')}
        </h1>
        <p className="max-w-2xl text-[length:var(--font-size-sm)] leading-relaxed text-[var(--text-secondary)] sm:text-[length:var(--font-size-base)]">
          {t('auth.login.subtitle')}
        </p>
      </div>

      {sessionNotice === 'expired' ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-[var(--space-5)] flex items-start gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] p-[var(--space-4)] text-[length:var(--font-size-sm)] text-[var(--text-primary)]"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]"
            aria-hidden="true"
          />
          <span>{t('auth.sessionExpiredNotice')}</span>
        </div>
      ) : null}

      <HudPanel
        accent={
          roleHint === 'admin' ? 'violet' : roleHint === 'moderator' ? 'green' : 'cyan'
        }
        padding="lg"
      >
        {/* Переключатель подсказок интерфейса без влияния на серверную роль */}
        <div className="mb-[var(--space-6)] space-y-[var(--space-3)]">
          <div
            role="group"
            aria-label={t('auth.login.roleToggleLabel')}
            className="grid grid-cols-1 gap-[var(--space-2)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-1 sm:grid-cols-3"
          >
            <button
              type="button"
              onClick={() => setRoleHint('user')}
              aria-pressed={roleHint === 'user'}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-[length:var(--font-size-sm)] font-semibold whitespace-nowrap transition-colors ${
                roleHint === 'user'
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('auth.login.roleUser')}</span>
            </button>
            <button
              type="button"
              onClick={() => setRoleHint('moderator')}
              aria-pressed={roleHint === 'moderator'}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-[length:var(--font-size-sm)] font-semibold whitespace-nowrap transition-colors ${
                roleHint === 'moderator'
                  ? 'bg-[var(--accent-green)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileEdit className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('auth.login.roleModerator')}</span>
            </button>
            <button
              type="button"
              onClick={() => setRoleHint('admin')}
              aria-pressed={roleHint === 'admin'}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-[length:var(--font-size-sm)] font-semibold whitespace-nowrap transition-colors ${
                roleHint === 'admin'
                  ? 'bg-[var(--accent-violet)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('auth.login.roleAdmin')}</span>
            </button>
          </div>

          <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3 py-2.5 text-[length:var(--font-size-xs)] leading-relaxed text-[var(--text-secondary)]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-cyan)]"
              aria-hidden="true"
            />
            <span>
              {roleHint === 'admin'
                ? t('auth.login.adminModeHint')
                : roleHint === 'moderator'
                  ? t('auth.login.moderatorModeHint')
                  : t('auth.login.userModeHint')}{' '}
              {t('auth.login.serverRoleAuthorityNote')}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-[var(--space-5)]" noValidate>
          {errorMessage ? (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--accent-red-border)] bg-[var(--accent-red-soft)] p-[var(--space-3)] text-[length:var(--font-size-sm)] text-[var(--text-primary)]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-red)]"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <div className="space-y-[var(--space-2)]">
            <label
              htmlFor="login-email"
              className="block text-[length:var(--font-size-sm)] font-medium text-[var(--text-primary)]"
            >
              {t('auth.fields.email')}
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={
                roleHint === 'admin'
                  ? 'admin@digitaltrace.org'
                  : roleHint === 'moderator'
                    ? 'moderator@digitaltrace.org'
                    : 'user@digitaltrace.org'
              }
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[length:var(--font-size-base)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
            />
          </div>

          <div className="space-y-[var(--space-2)]">
            <label
              htmlFor="login-password"
              className="block text-[length:var(--font-size-sm)] font-medium text-[var(--text-primary)]"
            >
              {t('auth.fields.password')}
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t('auth.fields.passwordPlaceholder')}
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pr-12 pl-3.5 text-[length:var(--font-size-base)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? t('scanner.password.hideButton')
                    : t('scanner.password.showButton')
                }
                aria-pressed={showPassword}
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-canvas-elevated)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-[var(--space-4)] pt-1">
            <CyberButton
              type="submit"
              size="lg"
              disabled={submitting}
              leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
            >
              {submitting ? t('auth.login.submitting') : t('auth.login.submit')}
            </CyberButton>

            <p className="text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
              {t('auth.login.noAccount')}{' '}
              <Link
                to="/register"
                className="font-semibold text-[var(--accent-cyan)] underline-offset-4 hover:underline"
              >
                {t('auth.login.registerLink')}
              </Link>
            </p>
          </div>
        </form>

        <div className="mt-[var(--space-6)] border-t border-[var(--border-subtle)] pt-[var(--space-4)] text-[length:var(--font-size-xs)] leading-relaxed text-[var(--text-muted)]">
          {t('auth.login.demoSeedNote')}
        </div>
      </HudPanel>
    </section>
  );
}
