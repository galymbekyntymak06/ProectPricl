import { applyIntensityAndPerformance } from '@/components/background/config';
import { useBackgroundMode } from '@/components/background/hooks/useBackgroundMode';
import { usePerformanceTier } from '@/components/background/hooks/usePerformanceTier';
import { AtmosphereOverlayLayer } from '@/components/background/layers/AtmosphereOverlayLayer';
import { CanvasNetworkLayer } from '@/components/background/layers/CanvasNetworkLayer';
import { NebulaGradientLayer } from '@/components/background/layers/NebulaGradientLayer';
import { RadarPulseLayer } from '@/components/background/layers/RadarPulseLayer';
import { useAnimationPreference } from '@/hooks/useAnimationPreference';
import { useAppStore } from '@/store/useAppStore';

/**
 * Единый фоновый контейнер приложения.
 * Монтируется один раз в корневом Layout, объединяет все 6 слоёв фона,
 * адаптируется к производительности и настройкам пользователя,
 * не получает фокус, не перехватывает клики и скрывается при печати (@media print).
 */
export function BackgroundScene() {
  const { mode, modeConfig, tone, theme } = useBackgroundMode();
  const {
    animationsEnabled,
    prefersReducedMotion,
    shouldAnimate: animAllowed,
  } = useAnimationPreference();
  const manualIntensity = useAppStore((s) => s.backgroundIntensity);

  const performance = usePerformanceTier({
    manualIntensity,
    isAnimationActive: animAllowed,
  });

  const effectiveConfig = applyIntensityAndPerformance(
    modeConfig,
    performance.effectiveIntensity,
    performance.isFpsDegraded,
  );
  const shouldAnimate =
    animAllowed && !performance.isPaused && performance.effectiveIntensity !== 'off';

  return (
    <div
      aria-hidden="true"
      data-testid="background-scene"
      data-background-mode={mode}
      data-background-tone={tone}
      data-theme-mode={theme}
      data-intensity={performance.effectiveIntensity}
      data-auto-light={String(performance.isAutoLight)}
      data-fps-degraded={String(performance.isFpsDegraded)}
      data-paused={String(performance.isPaused)}
      data-animations-enabled={String(animationsEnabled)}
      data-reduced-motion={String(prefersReducedMotion)}
      className="background-scene pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
    >
      {performance.effectiveIntensity !== 'off' ? (
        <div
          className="absolute inset-0 transition-opacity duration-500 ease-out"
          style={{ opacity: effectiveConfig.containerOpacity }}
        >
          <NebulaGradientLayer
            theme={theme}
            tone={tone}
            opacity={effectiveConfig.nebulaOpacity}
            animate={shouldAnimate}
          />

          <CanvasNetworkLayer
            theme={theme}
            tone={tone}
            gridOpacity={effectiveConfig.gridOpacity}
            particleCount={effectiveConfig.particleCount}
            networkLinksEnabled={effectiveConfig.networkLinksEnabled}
            digitalRainOpacity={effectiveConfig.digitalRainOpacity}
            animate={shouldAnimate}
          />

          <RadarPulseLayer
            theme={theme}
            tone={tone}
            enabled={effectiveConfig.radarEnabled}
            animate={shouldAnimate}
          />

          <AtmosphereOverlayLayer mode={mode} theme={theme} tone={tone} />
        </div>
      ) : null}
    </div>
  );
}

export default BackgroundScene;
