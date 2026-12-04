import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Lock,
  Search,
  Server,
  ShieldCheck,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { ToolIcon } from '@/features/tools/components/ToolIcon';
import {
  TOOLS_CATALOG,
  TOOLS_PRIVACY_CONFIG,
  computeToolsPrivacyBonus,
  filterToolsCatalog,
  type ToolCategory,
} from '@/features/tools/config';
import { useToolsStore } from '@/store/useToolsStore';

type FilterTab = 'all' | ToolCategory;

const FILTER_TABS: readonly FilterTab[] = ['all', 'local', 'server', 'materials'];

/**
 * Хаб раздела «Инструменты» (/tools):
 * поиск, фильтрация по категориям, статусы обработки («Работает в браузере» / «Нужно согласие»),
 * уважение feature-флагов и вклад в индекс приватности.
 */
export function ToolsHubPage() {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const featureFlags = useToolsStore((s) => s.featureFlags);
  const completedToolIds = useToolsStore((s) => s.completedToolIds);
  const loadFeatureFlags = useToolsStore((s) => s.loadFeatureFlags);

  useEffect(() => {
    void loadFeatureFlags();
  }, [loadFeatureFlags]);

  const filteredTools = useMemo(
    () =>
      filterToolsCatalog(TOOLS_CATALOG, selectedCategory, searchQuery, {
        getTitle: (tool) => t(`tools.items.${tool.id}.title`),
        getDescription: (tool) => t(`tools.items.${tool.id}.shortDescription`),
      }),
    [selectedCategory, searchQuery, t],
  );

  const toolsBonus = useMemo(
    () => computeToolsPrivacyBonus(completedToolIds),
    [completedToolIds],
  );

  const categoryCounts = useMemo(
    () => ({
      all: TOOLS_CATALOG.length,
      local: TOOLS_CATALOG.filter((tool) => tool.category === 'local').length,
      server: TOOLS_CATALOG.filter((tool) => tool.category === 'server').length,
      materials: TOOLS_CATALOG.filter((tool) => tool.category === 'materials').length,
    }),
    [],
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <StatusBadge
            tone="cyan"
            icon={<Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          >
            {t('tools.hub.badge')}
          </StatusBadge>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t('tools.hub.title')}
          </h1>
          <p className="text-base leading-relaxed text-[var(--text-secondary)]">
            {t('tools.hub.subtitle')}
          </p>
        </div>

        <HudPanel accent="green" padding="md" className="lg:min-w-80">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <TrendingUp className="h-3.5 w-3.5 text-[var(--accent-green)]" aria-hidden="true" />
                <span>{t('tools.hub.bonusHeading')}</span>
              </div>
              <p className="text-2xl font-bold text-[var(--text-primary)]">
                +{toolsBonus}{' '}
                <span className="text-sm font-medium text-[var(--text-muted)]">
                  / {TOOLS_PRIVACY_CONFIG.maxBonusPoints}
                </span>
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {t('tools.hub.completedCounter', {
                  done: completedToolIds.length,
                  total: TOOLS_CATALOG.length,
                })}
              </p>
            </div>
            <CyberButton to="/report" variant="secondary" size="sm">
              {t('nav.report')}
            </CyberButton>
          </div>
        </HudPanel>
      </div>

      <HudPanel padding="md" className="mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label={t('tools.hub.filterLabel')}
            className="flex flex-wrap gap-2"
          >
            {FILTER_TABS.map((tab) => {
              const active = selectedCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(tab)}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-cyan-border)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{t(`tools.categories.${tab}`)}</span>
                  <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs text-[var(--text-muted)]">
                    {categoryCounts[tab]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="tools-search-input" className="sr-only">
              {t('tools.hub.searchLabel')}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="tools-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('tools.hub.searchPlaceholder')}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] py-2 pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('tools.hub.clearSearch')}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </HudPanel>

      <p className="sr-only" aria-live="polite">
        {t('tools.hub.resultsAnnouncement', { count: filteredTools.length })}
      </p>

      {filteredTools.length === 0 ? (
        <HudPanel padding="lg">
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <ShieldCheck
              className="mb-3 h-10 w-10 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {t('tools.hub.emptyTitle')}
            </h2>
            <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
              {t('tools.hub.emptyDescription')}
            </p>
            <CyberButton
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
            >
              {t('tools.hub.resetFilters')}
            </CyberButton>
          </div>
        </HudPanel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => {
            const enabled = featureFlags[tool.id] !== false;
            const isDone = completedToolIds.includes(tool.id);
            const isBrowser = tool.processingMode === 'browser';

            return (
              <article
                key={tool.id}
                className={`glass-panel flex flex-col justify-between rounded-xl p-5 transition-colors ${
                  enabled
                    ? 'hover:border-[var(--accent-cyan-border)]'
                    : 'opacity-75'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge
                      tone={!enabled ? 'red' : isBrowser ? 'green' : 'amber'}
                      icon={
                        !enabled ? (
                          <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : isBrowser ? (
                          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Server className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )
                      }
                    >
                      {!enabled
                        ? t('tools.badges.disabledByAdmin')
                        : isBrowser
                          ? t('tools.badges.browserOnly')
                          : t('tools.badges.consentRequired')}
                    </StatusBadge>

                    {isDone ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-green)]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('tools.hub.doneShort')}</span>
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        +{tool.privacyWeight} {t('tools.hub.pointsShort')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] text-[var(--accent-cyan)]">
                      <ToolIcon iconKey={tool.iconKey} className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold leading-snug text-[var(--text-primary)]">
                        {t(`tools.items.${tool.id}.title`)}
                      </h2>
                      <p className="mt-1 text-xs font-medium text-[var(--text-muted)]">
                        {t(`tools.categories.${tool.category}`)}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {t(`tools.items.${tool.id}.shortDescription`)}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                  {enabled ? (
                    <Link
                      to={tool.route}
                      className="inline-flex min-h-10 w-full items-center justify-between rounded-lg bg-[var(--bg-canvas-elevated)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-cyan-soft)] hover:text-[var(--accent-cyan)]"
                    >
                      <span>{t('tools.hub.openTool')}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  ) : (
                    <div
                      aria-disabled="true"
                      className="inline-flex min-h-10 w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-3.5 py-2 text-sm font-medium text-[var(--text-muted)]"
                    >
                      <span>{t('tools.hub.disabledNoticeShort')}</span>
                      <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
