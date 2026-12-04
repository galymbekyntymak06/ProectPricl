import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SceneErrorBoundary } from '@/components/SceneErrorBoundary';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import { DigitalTwinFallback2D } from '@/scenes/DigitalTwinFallback2D';
import { useAppStore } from '@/store/useAppStore';

// Ленивая загрузка тяжёлой 3D-сцены для быстрого первого рендера
const LazyDigitalTwinScene = lazy(() => import('@/scenes/DigitalTwinScene'));

/**
 * Контейнер визуализации главного экрана: выбирает 3D-сцену или 2D-вариант.
 */
export function HeroVisualization() {
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const prefersReducedMotion = usePrefersReducedMotion();
  const { available: webglAvailable, isSoftwareGl } = useWebGLSupport();
  const [contextLost, setContextLost] = useState(false);

  const fallbackReason = prefersReducedMotion ? 'reduced-motion' : 'no-webgl';
  const shouldUseFallback = prefersReducedMotion || !webglAvailable || contextLost;

  const renderMode = shouldUseFallback
    ? prefersReducedMotion
      ? 'reduced-motion'
      : '2d-fallback'
    : '3d';

  return (
    <div
      className="relative h-[400px] w-full sm:h-[460px] lg:h-[540px]"
      data-render-mode={renderMode}
    >
      {shouldUseFallback ? (
        <DigitalTwinFallback2D reason={fallbackReason} />
      ) : (
        <SceneErrorBoundary fallback={<DigitalTwinFallback2D reason="no-webgl" />}>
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
            <LazyDigitalTwinScene
              theme={theme}
              isSoftwareGl={isSoftwareGl}
              onContextLost={() => setContextLost(true)}
            />
          </Suspense>
        </SceneErrorBoundary>
      )}
    </div>
  );
}
