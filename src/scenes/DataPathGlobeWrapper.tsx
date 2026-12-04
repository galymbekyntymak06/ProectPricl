import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pause, Play } from 'lucide-react';
import { SceneErrorBoundary } from '@/components/SceneErrorBoundary';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import { GlobeFallback2D } from '@/scenes/GlobeFallback2D';
import { useAppStore } from '@/store/useAppStore';

const LazyDataPathGlobeScene = lazy(() => import('@/scenes/DataPathGlobeScene'));

interface DataPathGlobeWrapperProps {
  activeNodeIds: readonly string[];
  isPaused: boolean;
  onTogglePause: () => void;
  heightClassName?: string;
}

/**
 * Контейнер 3D-глобуса пути данных с ленивой загрузкой и безопасным 2D-фолбэком.
 */
export function DataPathGlobeWrapper({
  activeNodeIds,
  isPaused,
  onTogglePause,
  heightClassName = 'h-[360px] sm:h-[420px] lg:h-[460px]',
}: DataPathGlobeWrapperProps) {
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const prefersReducedMotion = usePrefersReducedMotion();
  const { available: webglAvailable, isSoftwareGl } = useWebGLSupport();
  const [contextLost, setContextLost] = useState(false);

  const fallbackReason = prefersReducedMotion ? 'reduced-motion' : 'no-webgl';
  const shouldUseFallback = prefersReducedMotion || !webglAvailable || contextLost;

  return (
    <div className="space-y-3">
      <div
        className={`relative w-full ${heightClassName}`}
        data-render-mode={shouldUseFallback ? fallbackReason : '3d'}
      >
        {shouldUseFallback ? (
          <GlobeFallback2D
            reason={fallbackReason}
            activeNodeIds={activeNodeIds}
            isPaused={isPaused}
            onTogglePause={onTogglePause}
          />
        ) : (
          <SceneErrorBoundary
            fallback={
              <GlobeFallback2D
                reason="no-webgl"
                activeNodeIds={activeNodeIds}
                isPaused={isPaused}
                onTogglePause={onTogglePause}
              />
            }
          >
            <Suspense
              fallback={
                <div
                  className="flex h-full w-full items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)]"
                  role="status"
                  aria-live="polite"
                >
                  <span className="text-sm text-[var(--text-secondary)]">
                    {t('hero.loadingScene')}
                  </span>
                </div>
              }
            >
              <LazyDataPathGlobeScene
                theme={theme}
                isSoftwareGl={isSoftwareGl}
                isPaused={isPaused}
                activeNodeIds={activeNodeIds}
                onTogglePause={onTogglePause}
                onContextLost={() => setContextLost(true)}
              />
            </Suspense>
          </SceneErrorBoundary>
        )}
      </div>

      {/* Панель управления паузой и подсказка о клике по глобусу */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          {t('simulator.globe.clickHint')}
        </p>
        <button
          type="button"
          onClick={onTogglePause}
          data-testid="globe-pause-button"
          className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
        >
          {isPaused ? (
            <Play className="h-3.5 w-3.5 text-[var(--accent-green)]" aria-hidden="true" />
          ) : (
            <Pause className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
          )}
          <span>
            {isPaused
              ? t('simulator.globe.resumeAction')
              : t('simulator.globe.pauseAction')}
          </span>
        </button>
      </div>
    </div>
  );
}
