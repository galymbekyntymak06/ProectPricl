import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import {
  analyzePasswordStrength,
  type CrackTimeEstimate,
  type PasswordStrengthLevel,
} from '@/utils/passwordStrength';

const LEVEL_COLORS: Readonly<Record<PasswordStrengthLevel, string>> = {
  empty: 'var(--text-muted)',
  veryWeak: '#f43f5e',
  weak: '#fb923c',
  medium: '#fbbf24',
  strong: 'var(--accent-cyan)',
  veryStrong: 'var(--accent-green)',
};

function formatCrackTime(
  crackTime: CrackTimeEstimate,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  if (crackTime.unit === 'none') {
    return t('scanner.password.crackTime.none');
  }
  if (crackTime.unit === 'instant') {
    return t('scanner.password.crackTime.instant');
  }
  return t(`scanner.password.crackTime.${crackTime.unit}`, {
    count: crackTime.value,
  });
}

/**
 * Локальный анализатор надёжности и энтропии пароля для страницы /scanner.
 * Пароль хранится только в локальном состоянии компонента и никогда не покидает браузер.
 */
export function PasswordCheckerBlock() {
  const { t } = useTranslation();
  const prefersReducedMotion = usePrefersReducedMotion();
  const inputId = useId();
  const hintId = useId();

  const [password, setPassword] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  const analysis = useMemo(() => analyzePasswordStrength(password), [password]);
  const levelColor = LEVEL_COLORS[analysis.level];

  const charsetBadges = [
    {
      key: 'lowercase',
      active: analysis.hasLowercase,
      labelKey: 'scanner.password.pools.lowercase',
    },
    {
      key: 'uppercase',
      active: analysis.hasUppercase,
      labelKey: 'scanner.password.pools.uppercase',
    },
    {
      key: 'digits',
      active: analysis.hasDigits,
      labelKey: 'scanner.password.pools.digits',
    },
    {
      key: 'symbols',
      active: analysis.hasSymbols,
      labelKey: 'scanner.password.pools.symbols',
    },
  ] as const;

  return (
    <section
      className="glass-panel rounded-2xl p-6 sm:p-8"
      aria-labelledby="password-checker-heading"
      data-testid="password-checker-section"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2.5">
            <KeyRound
              className="h-5 w-5 shrink-0 text-[var(--accent-violet)]"
              aria-hidden="true"
            />
            <h2
              id="password-checker-heading"
              className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
            >
              {t('scanner.password.heading')}
            </h2>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('scanner.password.subtitle')}
          </p>
        </div>

        <p className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-green)]">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('scanner.password.localNotice')}</span>
        </p>
      </div>

      {/* Поле ввода пароля с переключением видимости и очисткой */}
      <div className="mt-6 max-w-2xl">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-[var(--text-secondary)]"
        >
          {t('scanner.password.inputLabel')}
        </label>

        <div className="relative mt-2 flex items-center">
          <input
            id={inputId}
            type={isVisible ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t('scanner.password.placeholder')}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={hintId}
            data-testid="password-input"
            className="min-h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] py-3 pr-24 pl-4 font-mono text-sm text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
          />

          <div className="absolute right-2 flex items-center gap-1">
            {password.length > 0 && (
              <button
                type="button"
                onClick={() => setPassword('')}
                aria-label={t('scanner.password.clearButton')}
                data-testid="password-clear-button"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsVisible((prev) => !prev)}
              aria-pressed={isVisible}
              aria-label={
                isVisible
                  ? t('scanner.password.hideButton')
                  : t('scanner.password.showButton')
              }
              data-testid="password-visibility-toggle"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
            >
              {isVisible ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <p id={hintId} className="mt-2 text-xs text-[var(--text-muted)]">
          {t('scanner.password.privacyHint')}
        </p>
      </div>

      {/* Индикатор надёжности и расчёты энтропии */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {t('scanner.password.strengthLabel')}
              </span>
              <span
                className="text-sm font-bold"
                style={{ color: levelColor }}
                data-testid="password-strength-label"
              >
                {t(`scanner.password.levels.${analysis.level}`)}
              </span>
            </div>

            <div
              className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-elevated)]"
              role="progressbar"
              aria-valuenow={analysis.scorePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('scanner.password.strengthLabel')}
            >
              <motion.div
                className="h-full rounded-full"
                initial={false}
                animate={{
                  width: `${analysis.scorePercent}%`,
                  backgroundColor: levelColor,
                }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.25,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4">
              <dt className="text-xs text-[var(--text-muted)]">
                {t('scanner.password.entropyLabel')}
              </dt>
              <dd
                className="mt-1 font-mono text-lg font-bold text-[var(--accent-cyan)] tabular-nums"
                data-testid="password-entropy-value"
              >
                {t('scanner.password.entropyBits', { count: analysis.entropyBits })}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4 sm:col-span-2">
              <dt className="text-xs text-[var(--text-muted)]">
                {t('scanner.password.crackTimeLabel')}
              </dt>
              <dd
                className="mt-1 font-mono text-base font-bold text-[var(--text-primary)] sm:text-lg"
                data-testid="password-crack-time"
              >
                {formatCrackTime(analysis.crackTime, t)}
              </dd>
            </div>
          </dl>

          {/* Состав символов */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {charsetBadges.map((item) => (
              <div
                key={item.key}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  item.active
                    ? 'border-[var(--accent-green)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    item.active
                      ? 'text-[var(--accent-green)]'
                      : 'text-[var(--text-muted)] opacity-45'
                  }`}
                  aria-hidden="true"
                />
                <span>{t(item.labelKey)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Советы по усилению пароля */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            {analysis.level === 'strong' || analysis.level === 'veryStrong' ? (
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[var(--accent-green)]"
                aria-hidden="true"
              />
            ) : (
              <ShieldAlert
                className="h-4 w-4 shrink-0 text-[var(--accent-violet)]"
                aria-hidden="true"
              />
            )}
            <h3>{t('scanner.password.adviceHeading')}</h3>
          </div>

          <AnimatePresence mode="wait">
            {analysis.length === 0 ? (
              <motion.p
                key="empty-advice"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]"
              >
                {t('scanner.password.emptyAdvice')}
              </motion.p>
            ) : analysis.adviceKeys.length === 0 ? (
              <motion.p
                key="great-advice"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="mt-3 text-sm leading-relaxed text-[var(--accent-green)]"
              >
                {t('scanner.password.advice.excellent')}
              </motion.p>
            ) : (
              <motion.ul
                key="tips-list"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]"
                data-testid="password-advice-list"
              >
                {analysis.adviceKeys.map((adviceKey) => (
                  <li key={adviceKey} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-cyan)]"
                      aria-hidden="true"
                    />
                    <span>{t(`scanner.password.advice.${adviceKey}`)}</span>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
