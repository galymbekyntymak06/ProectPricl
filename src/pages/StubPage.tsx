import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export type StubPageKey =
  'scanner' | 'simulator' | 'quest' | 'report' | 'rights' | 'sources' | 'notFound';

interface StubPageProps {
  pageKey: StubPageKey;
}

/** Страница-заглушка для маршрутов, которые будут реализованы в следующих этапах */
export function StubPage({ pageKey }: StubPageProps) {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="glass-panel rounded-2xl p-8 sm:p-10">
        {pageKey !== 'notFound' && (
          <p className="mb-3 text-xs font-medium text-[var(--accent-cyan)]">
            {t('pages.stageNotice')}
          </p>
        )}

        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {t(`pages.${pageKey}.title`)}
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
          {t(`pages.${pageKey}.subtitle`)}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('pages.backHome')}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
