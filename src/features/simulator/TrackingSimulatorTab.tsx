import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ExternalLink, RotateCcw, ShoppingBag, UserCheck } from 'lucide-react';
import { SIMULATED_SITES } from '@/data/simulatorData';
import { buildAdProfile } from '@/features/tracking/profileEngine';
import { DataPathGlobeWrapper } from '@/scenes/DataPathGlobeWrapper';
import { useSimulatorStore } from '@/store/useSimulatorStore';

/**
 * Вкладка 2: «Симулятор слежки» — визиты на вымышленные сайты, рост рекламного портрета
 * и появление связанных трекеров на 3D-глобусе.
 */
export function TrackingSimulatorTab() {
  const { t } = useTranslation();
  const visitedSites = useSimulatorStore((s) => s.visitedSites);
  const isGlobePaused = useSimulatorStore((s) => s.isGlobePaused);
  const toggleGlobePaused = useSimulatorStore((s) => s.toggleGlobePaused);
  const visitSite = useSimulatorStore((s) => s.visitSite);
  const resetTracking = useSimulatorStore((s) => s.resetTracking);

  const profile = useMemo(() => buildAdProfile(visitedSites), [visitedSites]);

  return (
    <div
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
      data-testid="tab-panel-tracking"
    >
      {/* Левая колонка: 5 вымышленных сайтов + 3D-карта активных трекеров */}
      <div className="space-y-6 lg:col-span-7">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            {t('simulator.tracking.sitesHeading')}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('simulator.tracking.sitesDescription')}
          </p>
        </div>

        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          data-testid="simulated-sites-grid"
        >
          {SIMULATED_SITES.map((site) => {
            const isVisited = visitedSites.includes(site.id);
            return (
              <article
                key={site.id}
                className={`glass-panel flex flex-col justify-between rounded-2xl p-4 transition-colors ${
                  isVisited ? 'border-[var(--accent-cyan)]' : ''
                }`}
              >
                <div>
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    {site.domain}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {t(site.titleKey)}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {t(site.descKey)}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {t('simulator.tracking.trackersCount', {
                      count: site.trackerNames.length,
                    })}
                  </span>

                  <button
                    type="button"
                    onClick={() => visitSite(site.id)}
                    data-testid={`visit-site-${site.id}`}
                    className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      isVisited
                        ? 'border border-[var(--accent-green)] text-[var(--accent-green)]'
                        : 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:bg-[var(--cta-bg-hover)]'
                    }`}
                  >
                    {isVisited ? (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isVisited
                        ? t('simulator.tracking.visitedButton')
                        : t('simulator.tracking.visitButton')}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* 3D-глобус активных трекеров, появившихся после визитов */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {t('simulator.tracking.globeHeading')}
            </h3>
            <span
              className="font-mono text-xs text-[var(--accent-cyan)] tabular-nums"
              data-testid="active-trackers-count"
            >
              {t('simulator.tracking.activeTrackersBadge', {
                count: profile.activeTrackerIds.length,
              })}
            </span>
          </div>

          <DataPathGlobeWrapper
            activeNodeIds={profile.activeTrackerIds}
            isPaused={isGlobePaused}
            onTogglePause={toggleGlobePaused}
            heightClassName="h-[300px] sm:h-[340px]"
          />
        </div>
      </div>

      {/* Правая боковая панель: растущий рекламный портрет */}
      <aside
        className="glass-panel rounded-2xl p-6 lg:sticky lg:top-24 lg:col-span-5"
        aria-label={t('simulator.tracking.profileHeading')}
        data-testid="ad-portrait-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2">
            <UserCheck
              className="h-5 w-5 shrink-0 text-[var(--accent-violet)]"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              {t('simulator.tracking.profileHeading')}
            </h2>
          </div>

          <button
            type="button"
            onClick={resetTracking}
            disabled={profile.visitedCount === 0}
            data-testid="reset-tracking-button"
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('simulator.tracking.resetButton')}</span>
          </button>
        </div>

        {/* Шкала точности профиля */}
        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {t('simulator.tracking.confidenceLabel')}
            </span>
            <span
              className="font-mono text-base font-bold text-[var(--accent-violet)] tabular-nums"
              data-testid="profile-confidence-value"
            >
              {profile.confidencePercent}%
            </span>
          </div>
          <div
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-elevated)]"
            role="progressbar"
            aria-valuenow={profile.confidencePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('simulator.tracking.confidenceLabel')}
          >
            <div
              className="h-full rounded-full bg-[var(--accent-violet)] transition-all duration-300"
              style={{ width: `${profile.confidencePercent}%` }}
            />
          </div>
        </div>

        {profile.visitedCount === 0 ? (
          <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-5">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('simulator.tracking.emptyPortrait')}
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Демография и доход */}
            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4">
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {t('simulator.tracking.ageLabel')}
                </dt>
                <dd
                  className="mt-1 font-mono text-sm font-semibold text-[var(--text-primary)]"
                  data-testid="profile-age-value"
                >
                  {t(`simulator.tracking.ages.${profile.estimatedAgeBracket}`)}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {t('simulator.tracking.incomeLabel')}
                </dt>
                <dd
                  className="mt-1 text-sm font-semibold text-[var(--text-primary)]"
                  data-testid="profile-income-value"
                >
                  {t(`simulator.tracking.incomes.${profile.estimatedIncomeTier}`)}
                </dd>
              </div>
            </dl>

            {/* Интересы */}
            <div>
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                {t('simulator.tracking.interestsLabel')}
              </h3>
              <ul className="mt-3 space-y-2.5" data-testid="profile-interests-list">
                {profile.interests.map((interest) => (
                  <li key={interest.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">
                        {t(`simulator.tracking.interests.${interest.id}`)}
                      </span>
                      <span className="font-mono text-[var(--accent-cyan)] tabular-nums">
                        {interest.weight}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-cyan)] transition-all duration-300"
                        style={{ width: `${interest.weight}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Предположительные покупки */}
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <ShoppingBag
                  className="h-3.5 w-3.5 text-[var(--accent-green)]"
                  aria-hidden="true"
                />
                <span>{t('simulator.tracking.purchasesLabel')}</span>
              </h3>
              <ul
                className="mt-2.5 space-y-1.5 text-sm text-[var(--text-primary)]"
                data-testid="profile-purchases-list"
              >
                {profile.likelyPurchases.map((purchaseId) => (
                  <li
                    key={purchaseId}
                    className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-green)]"
                      aria-hidden="true"
                    />
                    <span>{t(`simulator.tracking.purchases.${purchaseId}`)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Связанные рекламные трекеры */}
            <div className="border-t border-[var(--border-subtle)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--text-muted)]">
                {t('simulator.tracking.connectedTrackersLabel')}
              </h3>
              <p className="mt-1.5 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                {profile.activeTrackerNames.join(' · ')}
              </p>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
