import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Heart, RotateCcw } from 'lucide-react';
import { FILTER_BUBBLE_NEWS, NEWS_TOPICS } from '@/data/simulatorData';
import { computeBubbleFeed } from '@/features/tracking/filterBubbleEngine';
import { useSimulatorStore } from '@/store/useSimulatorStore';

/**
 * Вкладка 3: «Пузырь фильтров» — лента из 20 новостей, сужающаяся под действием кликов и лайков.
 */
export function FilterBubbleTab() {
  const { t } = useTranslation();
  const topicInteractions = useSimulatorStore((s) => s.topicInteractions);
  const clickedNewsIds = useSimulatorStore((s) => s.clickedNewsIds);
  const likedNewsIds = useSimulatorStore((s) => s.likedNewsIds);
  const clickNewsItem = useSimulatorStore((s) => s.clickNewsItem);
  const likeNewsItem = useSimulatorStore((s) => s.likeNewsItem);
  const resetBubble = useSimulatorStore((s) => s.resetBubble);

  const feedState = useMemo(
    () => computeBubbleFeed(FILTER_BUBBLE_NEWS, topicInteractions),
    [topicInteractions],
  );

  const diversityToneColor =
    feedState.diversityPercent >= 70
      ? 'var(--accent-green)'
      : feedState.diversityPercent >= 35
        ? 'var(--accent-cyan)'
        : 'var(--accent-violet)';

  const diversityStatusKey =
    feedState.diversityPercent >= 70
      ? 'simulator.bubble.statusWide'
      : feedState.diversityPercent >= 35
        ? 'simulator.bubble.statusNarrowing'
        : 'simulator.bubble.statusLocked';

  return (
    <div className="space-y-8" data-testid="tab-panel-bubble">
      {/* Панель индикатора разнообразия и сброса алгоритма */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              {t('simulator.bubble.heading')}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('simulator.bubble.description')}
            </p>
          </div>

          <button
            type="button"
            onClick={resetBubble}
            disabled={feedState.totalSignals === 0}
            data-testid="reset-bubble-button"
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('simulator.bubble.resetButton')}</span>
          </button>
        </div>

        {/* Шкала разнообразия ленты */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {t('simulator.bubble.diversityLabel')}
              </span>
              <span
                className="font-mono text-xl font-bold tabular-nums"
                style={{ color: diversityToneColor }}
                data-testid="feed-diversity-value"
              >
                {feedState.diversityPercent}%
              </span>
            </div>

            <div
              className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-elevated)]"
              role="progressbar"
              aria-valuenow={feedState.diversityPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('simulator.bubble.diversityLabel')}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${feedState.diversityPercent}%`,
                  backgroundColor: diversityToneColor,
                }}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {t(diversityStatusKey)}
              </span>
              <span className="font-mono text-[var(--text-muted)] tabular-nums">
                {t('simulator.bubble.visibleCount', {
                  count: feedState.visibleItems.length,
                  total: FILTER_BUBBLE_NEWS.length,
                })}
              </span>
            </div>
          </div>

          {/* Доли тем в текущей ленте */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4 lg:col-span-5">
            <p className="mb-2.5 text-xs font-semibold text-[var(--text-secondary)]">
              {t('simulator.bubble.topicMixHeading')}
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
              {NEWS_TOPICS.map((topic) => (
                <div key={topic} className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">
                    {t(`simulator.bubble.topics.${topic}`)}
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {feedState.topicShares[topic]}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Лента новостей */}
      <div
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
        data-testid="filter-bubble-feed"
      >
        {feedState.visibleItems.map((item) => {
          const isClicked = clickedNewsIds.includes(item.id);
          const isLiked = likedNewsIds.includes(item.id);

          return (
            <article
              key={item.id}
              data-topic={item.topic}
              className="glass-panel flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--accent-cyan)]">
                    {t(`simulator.bubble.topics.${item.topic}`)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {t('simulator.bubble.readMinutes', { count: item.readMinutes })}
                  </span>
                </div>

                <h3 className="mt-2 text-base font-semibold text-[var(--text-primary)]">
                  {t(item.titleKey)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t(item.summaryKey)}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => clickNewsItem(item.id, item.topic)}
                  data-testid={`news-click-${item.id}`}
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    isClicked
                      ? 'border-[var(--accent-cyan)] text-[var(--accent-cyan)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isClicked
                      ? t('simulator.bubble.openedButton')
                      : t('simulator.bubble.openButton')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => likeNewsItem(item.id, item.topic)}
                  aria-pressed={isLiked}
                  data-testid={`news-like-${item.id}`}
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    isLiked
                      ? 'border-[var(--accent-violet)] text-[var(--accent-violet)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{t('simulator.bubble.likeButton')}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
