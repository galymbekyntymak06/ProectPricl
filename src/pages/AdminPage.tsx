import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  FileEdit,
  LogOut,
  RefreshCw,
  Shield,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { Can } from '@/components/Can';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { TOOLS_CATALOG, isValidToolId, type ToolId } from '@/features/tools/config';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/store/useAuthStore';
import { useToolsStore } from '@/store/useToolsStore';
import {
  apiGetAdminToolFlags,
  apiGetAdminToolStats,
  apiUpdateAdminToolFlag,
  type ToolUsageStatItem,
} from '@/utils/toolsApi';

/** Защищённый кабинет администратора (/admin) с правами RBAC, управлением feature-флагами и статистикой /tools */
export function AdminPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, permissions } = usePermissions();
  const accessToken = useAuthStore((s) => s.accessToken);
  const logout = useAuthStore((s) => s.logout);
  const setToolFlagLocal = useToolsStore((s) => s.setToolFlagLocal);

  const [toolStats, setToolStats] = useState<ToolUsageStatItem[]>([]);
  const [totalUsages, setTotalUsages] = useState(0);
  const [flagStates, setFlagStates] = useState<Record<string, boolean>>({});
  const [loadingTools, setLoadingTools] = useState(false);
  const [togglingToolId, setTogglingToolId] = useState<string | null>(null);
  const [toolsError, setToolsError] = useState<string | null>(null);
  const [toolsNotice, setToolsNotice] = useState<string | null>(null);

  const loadAdminToolsData = useCallback(async () => {
    if (!accessToken) {
      return;
    }
    setLoadingTools(true);
    setToolsError(null);
    try {
      const [flagsList, statsRes] = await Promise.all([
        apiGetAdminToolFlags(accessToken),
        apiGetAdminToolStats(accessToken),
      ]);
      const nextFlags: Record<string, boolean> = {};
      for (const item of flagsList) {
        nextFlags[item.tool_id] = item.enabled;
        if (isValidToolId(item.tool_id)) {
          setToolFlagLocal(item.tool_id, item.enabled);
        }
      }
      setFlagStates(nextFlags);
      setToolStats(statsRes.items);
      setTotalUsages(statsRes.total_usages);
    } catch {
      setToolsError(t('adminTools.loadFailed'));
    } finally {
      setLoadingTools(false);
    }
  }, [accessToken, setToolFlagLocal, t]);

  useEffect(() => {
    void loadAdminToolsData();
  }, [loadAdminToolsData]);

  const handleToggleFlag = async (toolId: ToolId) => {
    if (!accessToken || togglingToolId) {
      return;
    }
    const nextEnabled = !(flagStates[toolId] ?? true);
    setTogglingToolId(toolId);
    setToolsError(null);
    setToolsNotice(null);
    try {
      const updated = await apiUpdateAdminToolFlag(accessToken, toolId, nextEnabled);
      setFlagStates((prev) => ({ ...prev, [toolId]: updated.enabled }));
      setToolFlagLocal(toolId, updated.enabled);
      setToolStats((prev) =>
        prev.map((item) =>
          item.tool_id === toolId ? { ...item, enabled: updated.enabled } : item,
        ),
      );
      setToolsNotice(
        t('adminTools.toggleSaved', {
          tool: t(`tools.items.${toolId}.title`),
          state: updated.enabled ? t('adminTools.stateOn') : t('adminTools.stateOff'),
        }),
      );
    } catch {
      setToolsError(t('adminTools.toggleFailed'));
    } finally {
      setTogglingToolId(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const statsById = new Map(toolStats.map((item) => [item.tool_id, item]));

  return (
    <section className="mx-auto max-w-5xl px-[var(--space-4)] py-[var(--space-10)] sm:px-[var(--space-6)]">
      <div className="mb-[var(--space-6)] flex flex-wrap items-start justify-between gap-[var(--space-4)]">
        <div className="space-y-[var(--space-2)]">
          <StatusBadge
            tone="violet"
            icon={<Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          >
            {t('adminShell.roleBadge')}
          </StatusBadge>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {t('adminShell.title')}
          </h1>
          <p className="text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            {t('dashboardShell.signedInAs', { email: user?.email ?? '' })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[var(--space-2)]">
          <Can permission="content:write">
            <CyberButton
              to="/moderator"
              variant="secondary"
              leftIcon={<FileEdit className="h-4 w-4" aria-hidden="true" />}
            >
              {t('nav.moderator')}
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

      <div className="space-y-6">
        <HudPanel accent="violet" padding="lg">
          <div className="space-y-[var(--space-4)]">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {t('adminShell.readyTitle')}
            </h2>
            <p className="max-w-2xl text-[length:var(--font-size-sm)] leading-relaxed text-[var(--text-secondary)]">
              {t('adminShell.readyDescription')}
            </p>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-[var(--space-4)]">
              <div className="mb-[var(--space-2)] flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <ShieldCheck
                  className="h-4 w-4 text-[var(--accent-violet)]"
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

        <Can permission="settings:read">
          <HudPanel accent="cyan" padding="lg">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Activity
                      className="h-4 w-4 text-[var(--accent-cyan)]"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                      {t('adminTools.heading')}
                    </h2>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {t('adminTools.subtitle', { total: totalUsages })}
                  </p>
                </div>

                <CyberButton
                  variant="secondary"
                  size="sm"
                  onClick={() => void loadAdminToolsData()}
                  disabled={loadingTools}
                  leftIcon={
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${loadingTools ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                  }
                >
                  {t('dashboard.actions.refresh')}
                </CyberButton>
              </div>

              {toolsError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-[var(--accent-red)]/30 bg-[var(--accent-red)]/10 px-3 py-2 text-xs font-medium text-[var(--accent-red)]"
                >
                  {toolsError}
                </p>
              ) : null}

              {toolsNotice ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-lg border border-[var(--accent-green-border)] bg-[var(--accent-green-soft)] px-3 py-2 text-xs font-medium text-[var(--accent-green)]"
                >
                  {toolsNotice}
                </p>
              ) : null}

              <div className="grid gap-2.5 sm:grid-cols-2">
                {TOOLS_CATALOG.map((tool) => {
                  const enabled = flagStates[tool.id] ?? true;
                  const stat = statsById.get(tool.id);
                  const isBusy = togglingToolId === tool.id;

                  return (
                    <div
                      key={tool.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {t(`tools.items.${tool.id}.title`)}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {t(`tools.categories.${tool.category}`)} ·{' '}
                          {t('adminTools.usageCountLabel', {
                            count: stat?.usage_count ?? 0,
                          })}
                        </p>
                      </div>

                      <Can permission="settings:write">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={t('adminTools.switchAria', {
                            tool: t(`tools.items.${tool.id}.title`),
                          })}
                          disabled={isBusy}
                          onClick={() => void handleToggleFlag(tool.id)}
                          className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            enabled
                              ? 'border-[var(--accent-green-border)] bg-[var(--accent-green-soft)] text-[var(--accent-green)]'
                              : 'border-[var(--accent-red)]/30 bg-[var(--accent-red)]/10 text-[var(--accent-red)]'
                          }`}
                        >
                          {enabled ? (
                            <ToggleRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <ToggleLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {enabled ? t('adminTools.stateOn') : t('adminTools.stateOff')}
                          </span>
                        </button>
                      </Can>
                    </div>
                  );
                })}
              </div>
            </div>
          </HudPanel>
        </Can>
      </div>
    </section>
  );
}
