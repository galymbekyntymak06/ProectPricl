import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  FileCheck2,
  Globe,
  Info,
  Landmark,
  Scale,
  Shield,
  Trash2,
} from 'lucide-react';

const JURISDICTIONS = ['gdpr', 'rf152', 'kz94v'] as const;
const CORE_RIGHTS = ['access', 'rectify', 'erase', 'withdraw', 'object'] as const;
const REVOKE_STEPS = ['browser', 'account', 'request', 'regulator'] as const;

/**
 * Страница /rights: понятный разбор законов о персональных данных (GDPR, 152-ФЗ, Закон РК),
 * базовых прав пользователя и практических шагов по отзыву согласия.
 */
export function RightsPage() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="max-w-3xl">
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--accent-cyan)]">
          <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('rights.eyebrow')}</span>
        </p>

        <h1
          className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          {t('rights.title')}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t('rights.subtitle')}
        </p>
      </div>

      {/* Важное юридическое уточнение */}
      <aside
        aria-label={t('rights.disclaimer.heading')}
        className="mt-7 rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-cyan-soft)] p-5"
      >
        <div className="flex items-start gap-3">
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-cyan)]"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('rights.disclaimer.heading')}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('rights.disclaimer.body')}
            </p>
          </div>
        </div>
      </aside>

      {/* Сравнение ключевых законов: GDPR, 152-ФЗ, Закон РК № 94-V */}
      <div className="mt-10">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t('rights.laws.heading')}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {t('rights.laws.subtitle')}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {JURISDICTIONS.map((key) => {
            const Icon = key === 'gdpr' ? Globe : Landmark;
            return (
              <article
                key={key}
                className="glass-panel flex flex-col justify-between rounded-2xl p-6"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-cyan)]">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t(`rights.laws.items.${key}.region`)}</span>
                  </div>

                  <h3 className="mt-2.5 text-lg font-semibold text-[var(--text-primary)]">
                    {t(`rights.laws.items.${key}.title`)}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {t(`rights.laws.items.${key}.summary`)}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <li className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-green)]"
                        aria-hidden="true"
                      />
                      <span>{t(`rights.laws.items.${key}.point1`)}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-green)]"
                        aria-hidden="true"
                      />
                      <span>{t(`rights.laws.items.${key}.point2`)}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-green)]"
                        aria-hidden="true"
                      />
                      <span>{t(`rights.laws.items.${key}.point3`)}</span>
                    </li>
                  </ul>
                </div>

                <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs font-medium text-[var(--text-muted)]">
                  {t(`rights.laws.items.${key}.authority`)}
                </p>
              </article>
            );
          })}
        </div>
      </div>

      {/* Основные права пользователя */}
      <div className="mt-12">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t('rights.userRights.heading')}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {t('rights.userRights.subtitle')}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_RIGHTS.map((rightKey) => (
            <article key={rightKey} className="glass-panel rounded-2xl p-5">
              <div className="flex items-center gap-2 text-[var(--accent-violet)]">
                <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {t(`rights.userRights.items.${rightKey}.title`)}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(`rights.userRights.items.${rightKey}.body`)}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Как отозвать согласие и удалить свои данные */}
      <div className="mt-12">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            {t('rights.revoke.heading')}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {t('rights.revoke.subtitle')}
          </p>
        </div>

        <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {REVOKE_STEPS.map((stepKey, idx) => {
            const StepIcon = idx === 2 ? FileCheck2 : Trash2;
            return (
              <li
                key={stepKey}
                className="glass-panel flex items-start gap-4 rounded-2xl p-5"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-cyan-soft)] text-sm font-bold text-[var(--accent-cyan)]"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {idx + 1}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <StepIcon
                      className="h-4 w-4 shrink-0 text-[var(--accent-green)]"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {t(`rights.revoke.steps.${stepKey}.title`)}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {t(`rights.revoke.steps.${stepKey}.body`)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
