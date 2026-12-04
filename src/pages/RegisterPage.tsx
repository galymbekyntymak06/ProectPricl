import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  ShieldPlus,
  UserPlus,
} from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { useAuthStore } from '@/store/useAuthStore';
import { ApiClientError } from '@/utils/authApi';

/** Страница регистрации нового пользователя облачного режима */
export function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const register = useAuthStore((s) => s.register);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user && accessToken) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, accessToken, navigate]);

  const hasMinLength = password.length >= 8;
  const hasLetterAndDigitOrPassphrase =
    password.length >= 12 || (/[A-Za-zА-Яа-яЁё]/.test(password) && /\d/.test(password));
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage(t('auth.errors.emptyFields'));
      return;
    }
    if (!hasMinLength || !hasLetterAndDigitOrPassphrase) {
      setErrorMessage(t('auth.errors.weakPassword'));
      return;
    }
    if (!passwordsMatch) {
      setErrorMessage(t('auth.errors.passwordMismatch'));
      return;
    }
    if (!consentAccepted) {
      setErrorMessage(t('auth.errors.consentRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register(trimmedEmail, password);
      navigate(createdUser.role === 'admin' ? '/admin' : '/dashboard', {
        replace: true,
      });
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
          tone="green"
          icon={<ShieldPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        >
          {t('auth.cloudOptionalBadge')}
        </StatusBadge>
        <h1
          className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          style={{ textWrap: 'balance' }}
        >
          {t('auth.register.title')}
        </h1>
        <p className="max-w-2xl text-[length:var(--font-size-sm)] leading-relaxed text-[var(--text-secondary)] sm:text-[length:var(--font-size-base)]">
          {t('auth.register.subtitle')}
        </p>
      </div>

      <HudPanel accent="cyan" padding="lg">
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
              htmlFor="register-email"
              className="block text-[length:var(--font-size-sm)] font-medium text-[var(--text-primary)]"
            >
              {t('auth.fields.email')}
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[length:var(--font-size-base)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2">
            <div className="space-y-[var(--space-2)]">
              <label
                htmlFor="register-password"
                className="block text-[length:var(--font-size-sm)] font-medium text-[var(--text-primary)]"
              >
                {t('auth.fields.password')}
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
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

            <div className="space-y-[var(--space-2)]">
              <label
                htmlFor="register-confirm-password"
                className="block text-[length:var(--font-size-sm)] font-medium text-[var(--text-primary)]"
              >
                {t('auth.fields.confirmPassword')}
              </label>
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder={t('auth.fields.confirmPasswordPlaceholder')}
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[length:var(--font-size-base)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
              />
            </div>
          </div>

          <ul
            aria-label={t('auth.register.passwordRulesHeading')}
            className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3 text-[length:var(--font-size-xs)] text-[var(--text-secondary)]"
          >
            <li className="flex items-center gap-2">
              {hasMinLength ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[var(--accent-green)]"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              )}
              <span>{t('auth.register.ruleLength')}</span>
            </li>
            <li className="flex items-center gap-2">
              {hasLetterAndDigitOrPassphrase ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[var(--accent-green)]"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              )}
              <span>{t('auth.register.ruleMix')}</span>
            </li>
            <li className="flex items-center gap-2">
              {passwordsMatch ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[var(--accent-green)]"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              )}
              <span>{t('auth.register.ruleMatch')}</span>
            </li>
          </ul>

          <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3 text-[length:var(--font-size-xs)] leading-relaxed text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(event) => setConsentAccepted(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-cyan)]"
            />
            <span>
              {t('auth.register.consentText')}{' '}
              <Link
                to="/rights"
                className="font-semibold text-[var(--accent-cyan)] underline-offset-4 hover:underline"
              >
                {t('nav.rights')}
              </Link>
              .
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-[var(--space-4)] pt-1">
            <CyberButton
              type="submit"
              size="lg"
              disabled={submitting}
              leftIcon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
            >
              {submitting ? t('auth.register.submitting') : t('auth.register.submit')}
            </CyberButton>

            <p className="text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
              {t('auth.register.haveAccount')}{' '}
              <Link
                to="/login"
                className="font-semibold text-[var(--accent-cyan)] underline-offset-4 hover:underline"
              >
                {t('auth.register.loginLink')}
              </Link>
            </p>
          </div>
        </form>
      </HudPanel>
    </section>
  );
}
