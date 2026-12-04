import { useTranslation } from 'react-i18next';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { useAuthStore } from '@/store/useAuthStore';
import { getDefaultHomeRouteForRole } from '@/utils/permissions';

/** Страница ошибки 403 при попытке открыть раздел без нужных прав или роли */
export function ForbiddenPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const homeRoute = getDefaultHomeRouteForRole(user?.role);

  return (
    <section className="mx-auto max-w-2xl px-[var(--space-4)] py-[var(--space-16)] sm:px-[var(--space-6)]">
      <HudPanel accent="red" padding="lg">
        <div className="space-y-[var(--space-4)]">
          <StatusBadge
            tone="red"
            icon={<ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          >
            {t('forbidden.badge')}
          </StatusBadge>

          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {t('forbidden.title')}
          </h1>

          <p className="text-[length:var(--font-size-base)] leading-relaxed text-[var(--text-secondary)]">
            {t('forbidden.description')}
          </p>

          <div className="flex flex-wrap gap-[var(--space-3)] pt-2">
            {user ? (
              <CyberButton to={homeRoute} variant="primary">
                {user.role === 'moderator'
                  ? t('nav.moderator')
                  : t('forbidden.goDashboard')}
              </CyberButton>
            ) : (
              <CyberButton to="/login" variant="primary">
                {t('nav.login')}
              </CyberButton>
            )}
            <CyberButton
              to="/"
              variant="secondary"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              {t('pages.backHome')}
            </CyberButton>
          </div>
        </div>
      </HudPanel>
    </section>
  );
}
