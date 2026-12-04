import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { FileEdit, LogOut, ShieldCheck } from 'lucide-react';
import { Can } from '@/components/Can';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/store/useAuthStore';

/** Защищённая панель модератора (/moderator) — управление учебным контентом и просмотр статистики квеста */
export function ModeratorPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, permissions } = usePermissions();
  const logout = useAuthStore((s) => s.logout);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <section className="mx-auto max-w-5xl px-[var(--space-4)] py-[var(--space-10)] sm:px-[var(--space-6)]">
      <div className="mb-[var(--space-6)] flex flex-wrap items-start justify-between gap-[var(--space-4)]">
        <div className="space-y-[var(--space-2)]">
          <StatusBadge
            tone="green"
            icon={<FileEdit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          >
            {t('moderatorShell.roleBadge')}
          </StatusBadge>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {t('moderatorShell.title')}
          </h1>
          <p className="text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            {t('dashboardShell.signedInAs', { email: user?.email ?? '' })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[var(--space-2)]">
          <Can permission="stats:read">
            <CyberButton to="/admin" variant="secondary">
              {t('nav.admin')}
            </CyberButton>
          </Can>
          <CyberButton
            variant="ghost"
            onClick={() => void handleLogout()}
            leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          >
            {t('auth.logoutButton')}
          </CyberButton>
        </div>
      </div>

      <HudPanel accent="green" padding="lg">
        <div className="space-y-[var(--space-4)]">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {t('moderatorShell.readyTitle')}
          </h2>
          <p className="max-w-2xl text-[length:var(--font-size-sm)] leading-relaxed text-[var(--text-secondary)]">
            {t('moderatorShell.readyDescription')}
          </p>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-[var(--space-4)]">
            <div className="mb-[var(--space-2)] flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <ShieldCheck
                className="h-4 w-4 text-[var(--accent-green)]"
                aria-hidden="true"
              />
              <span>
                {t('rbac.grantedPermissionsLabel', { count: permissions.length })}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((perm) => (
                <code
                  key={perm}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                >
                  {perm}
                </code>
              ))}
            </div>
          </div>
        </div>
      </HudPanel>
    </section>
  );
}
