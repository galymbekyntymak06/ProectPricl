import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { NAV_ROUTES } from '@/data/navigation';

/** Подвал сайта с гарантией локальной обработки данных и ссылками разделов */
export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="max-w-lg space-y-1.5">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {t('footer.privacyPromise')}
          </p>
          <p className="text-xs text-[var(--text-muted)]">{t('footer.copyright')}</p>
        </div>

        <nav
          aria-label={t('footer.linksLabel')}
          className="flex flex-wrap gap-x-5 gap-y-2"
        >
          <Link
            to="/"
            className="text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-cyan)]"
          >
            {t('nav.home')}
          </Link>
          {NAV_ROUTES.map((route) => (
            <Link
              key={route.path}
              to={route.path}
              className="text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-cyan)]"
            >
              {t(route.labelKey)}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
