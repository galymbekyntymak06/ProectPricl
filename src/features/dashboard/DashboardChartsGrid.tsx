import { useTranslation } from 'react-i18next';
import { Activity, BarChart3, Layers, PieChart } from 'lucide-react';
import { HudPanel } from '@/components/ui';
import {
  buildIndexTrendSeries,
  buildLevelDistribution,
  buildModuleComparisonBars,
  buildQuestScoreSeries,
} from '@/utils/dashboardCharts';
import type { PrivacyBreakdownItem } from '@/utils/privacyIndex';
import type { CloudQuizResult, CloudResultItem } from '@/utils/resultsApi';

interface DashboardChartsGridProps {
  items: readonly CloudResultItem[];
  quizResults: readonly CloudQuizResult[];
  localBreakdown: {
    fingerprint: PrivacyBreakdownItem;
    quest: PrivacyBreakdownItem;
    checklist: PrivacyBreakdownItem;
  };
}

/**
 * Сетка из 4 доступных SVG-графиков личной динамики приватности:
 * 1. Линейный график индекса приватности
 * 2. Столбчатая диаграмма баллов квеста
 * 3. Сравнение 3 модулей (локально vs последнее облачное сохранение)
 * 4. Распределение сохранённых отчётов по уровням защиты
 */
export function DashboardChartsGrid({
  items,
  quizResults,
  localBreakdown,
}: DashboardChartsGridProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('en') ? 'en' : 'ru';

  const indexSeries = buildIndexTrendSeries(items, lang);
  const questSeries = buildQuestScoreSeries(quizResults, lang);
  const latestItem = items[0] ?? null;
  const moduleBars = buildModuleComparisonBars(localBreakdown, latestItem);
  const distribution = buildLevelDistribution(items);

  // Координаты для линейного графика 1 (viewBox 360x140)
  const chartW = 360;
  const chartH = 140;
  const padX = 24;
  const padY = 18;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const lineCoords = indexSeries.map((point, idx) => {
    const x =
      indexSeries.length === 1
        ? padX + plotW / 2
        : padX + (idx / (indexSeries.length - 1)) * plotW;
    const y = padY + (1 - point.value / 100) * plotH;
    return { ...point, x, y };
  });

  const linePath = lineCoords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    lineCoords.length > 0
      ? `${linePath} L ${lineCoords[lineCoords.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${lineCoords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';

  const levelColor = {
    protected: 'var(--accent-green)',
    moderate: 'var(--accent-cyan)',
    vulnerable: 'var(--accent-amber)',
  } as const;

  const totalDistCount = distribution.reduce((acc, s) => acc + s.count, 0);

  return (
    <div className="grid grid-cols-1 gap-[var(--space-5)] lg:grid-cols-2">
      {/* График 1: Динамика индекса приватности */}
      <HudPanel accent="cyan" padding="md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('dashboard.charts.indexTrendTitle')}
            </h3>
          </div>
          <span
            className="text-xs font-medium text-[var(--text-muted)]"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {indexSeries.length > 0
              ? `${indexSeries[indexSeries.length - 1].value}/100`
              : '—'}
          </span>
        </div>

        {indexSeries.length === 0 ? (
          <p className="mt-6 text-xs text-[var(--text-secondary)]">
            {t('dashboard.charts.emptyHint')}
          </p>
        ) : (
          <div className="mt-3">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              role="img"
              aria-label={t('dashboard.charts.indexTrendTitle')}
              className="h-36 w-full overflow-visible"
            >
              {[0, 50, 100].map((tick) => {
                const y = padY + (1 - tick / 100) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 4"
                    />
                    <text x={4} y={y + 3} fontSize="9" fill="var(--text-muted)">
                      {tick}
                    </text>
                  </g>
                );
              })}

              {lineCoords.length > 1 ? (
                <>
                  <path d={areaPath} fill="var(--accent-cyan-soft)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="var(--accent-cyan)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : null}

              {lineCoords.map((pt) => (
                <g key={pt.id}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill="var(--bg-surface)"
                    stroke="var(--accent-cyan)"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={chartH - 2}
                    textAnchor="middle"
                    fontSize="9"
                    fill="var(--text-muted)"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
      </HudPanel>

      {/* График 2: Баллы квеста безопасности */}
      <HudPanel accent="violet" padding="md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3
              className="h-4 w-4 text-[var(--accent-violet)]"
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('dashboard.charts.questBarsTitle')}
            </h3>
          </div>
          <span
            className="text-xs font-medium text-[var(--text-muted)]"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {questSeries.length > 0
              ? `${questSeries[questSeries.length - 1].value}/100`
              : '—'}
          </span>
        </div>

        {questSeries.length === 0 ? (
          <p className="mt-6 text-xs text-[var(--text-secondary)]">
            {t('dashboard.charts.emptyHint')}
          </p>
        ) : (
          <div className="mt-3">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              role="img"
              aria-label={t('dashboard.charts.questBarsTitle')}
              className="h-36 w-full"
            >
              {[0, 50, 100].map((tick) => {
                const y = padY + (1 - tick / 100) * plotH;
                return (
                  <line
                    key={tick}
                    x1={padX}
                    x2={chartW - padX}
                    y1={y}
                    y2={y}
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 4"
                  />
                );
              })}

              {questSeries.map((bar, idx) => {
                const slotW = plotW / Math.max(1, questSeries.length);
                const barW = Math.min(26, Math.max(10, slotW * 0.55));
                const x = padX + idx * slotW + (slotW - barW) / 2;
                const h = Math.max(4, (bar.value / 100) * plotH);
                const y = padY + plotH - h;
                return (
                  <g key={bar.id}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="4"
                      fill={levelColor[bar.level]}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 4}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="600"
                      fill="var(--text-primary)"
                    >
                      {bar.value}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={chartH - 2}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--text-muted)"
                    >
                      {bar.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </HudPanel>

      {/* График 3: Сравнение 3 модулей (текущий браузер vs облачный снимок) */}
      <HudPanel accent="green" padding="md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[var(--accent-green)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('dashboard.charts.moduleCompareTitle')}
            </h3>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            {t('dashboard.charts.localVsCloud')}
          </span>
        </div>

        <div className="mt-4 space-y-3.5">
          {moduleBars.map((row) => (
            <div key={row.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  {t(`report.breakdown.${row.id}.title`)}
                </span>
                <span
                  className="text-[var(--text-secondary)]"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {row.localScore}
                  {row.cloudScore !== null ? ` / ${row.cloudScore}` : ''}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-cyan)]"
                    style={{ width: `${row.localScore}%` }}
                  />
                </div>
                {row.cloudScore !== null ? (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-green)]"
                      style={{ width: `${row.cloudScore}%` }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </HudPanel>

      {/* График 4: Распределение уровней защиты в истории */}
      <HudPanel accent="amber" padding="md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('dashboard.charts.levelsDistTitle')}
            </h3>
          </div>
          <span
            className="text-xs text-[var(--text-muted)]"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {t('dashboard.charts.totalRecords', { count: totalDistCount })}
          </span>
        </div>

        {totalDistCount === 0 ? (
          <p className="mt-6 text-xs text-[var(--text-secondary)]">
            {t('dashboard.charts.emptyHint')}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <div
              className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]"
              role="img"
              aria-label={t('dashboard.charts.levelsDistTitle')}
            >
              {distribution.map((slice) =>
                slice.percent > 0 ? (
                  <div
                    key={slice.level}
                    style={{
                      width: `${slice.percent}%`,
                      backgroundColor: levelColor[slice.level],
                    }}
                  />
                ) : null,
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {distribution.map((slice) => (
                <div
                  key={slice.level}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-3 py-2"
                >
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: levelColor[slice.level] }}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {t(`report.levels.${slice.level}.title`)}
                    </span>
                  </div>
                  <p
                    className="mt-1 text-sm font-bold text-[var(--text-primary)]"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {slice.count} ({slice.percent}%)
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </HudPanel>
    </div>
  );
}
