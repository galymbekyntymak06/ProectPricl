import { useEffect, useMemo, useState } from 'react';
import {
  PERFORMANCE_TIER_CONFIG,
  type BackgroundIntensity,
} from '@/components/background/config';

export interface NavigatorEnvironmentLike {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

export interface LowEndEnvironmentInfo {
  isSaveData: boolean;
  isWeakDevice: boolean;
  isLowEnd: boolean;
}

export interface PerformanceTierState {
  effectiveIntensity: BackgroundIntensity;
  isAutoLight: boolean;
  isFpsDegraded: boolean;
  isTabHidden: boolean;
  isFullscreenPaused: boolean;
  isPaused: boolean;
  environment: LowEndEnvironmentInfo;
}

/**
 * Определяет экономию трафика (Save-Data) и слабые характеристики устройства
 * (мало логических ядер или оперативной памяти).
 */
export function detectLowEndEnvironment(
  nav: NavigatorEnvironmentLike | undefined = typeof navigator !== 'undefined'
    ? (navigator as NavigatorEnvironmentLike)
    : undefined,
): LowEndEnvironmentInfo {
  if (!nav) {
    return { isSaveData: false, isWeakDevice: false, isLowEnd: false };
  }

  const isSaveData = Boolean(nav.connection?.saveData);
  const lowCores =
    typeof nav.hardwareConcurrency === 'number' &&
    nav.hardwareConcurrency > 0 &&
    nav.hardwareConcurrency <= PERFORMANCE_TIER_CONFIG.lowEndMaxCores;
  const lowMemory =
    typeof nav.deviceMemory === 'number' &&
    nav.deviceMemory > 0 &&
    nav.deviceMemory <= PERFORMANCE_TIER_CONFIG.lowEndMaxMemoryGb;

  const isWeakDevice = lowCores || lowMemory;
  return {
    isSaveData,
    isWeakDevice,
    isLowEnd: isSaveData || isWeakDevice,
  };
}

/**
 * Выбирает итоговую интенсивность фона:
 * ручной выбор пользователя (выкл/лёгкая/полная) всегда переопределяет авторежим;
 * если ручного выбора нет, при Save-Data или слабом устройстве включается лёгкий режим.
 */
export function resolveEffectiveIntensity(
  manualIntensity: BackgroundIntensity | null,
  environment: LowEndEnvironmentInfo,
): { intensity: BackgroundIntensity; isAutoLight: boolean } {
  if (manualIntensity !== null) {
    return {
      intensity: manualIntensity,
      isAutoLight: false,
    };
  }

  if (environment.isLowEnd) {
    return {
      intensity: 'light',
      isAutoLight: true,
    };
  }

  return {
    intensity: 'full',
    isAutoLight: false,
  };
}

/**
 * Вычисляет средний FPS по массиву длительностей кадров,
 * отбрасывая аномальные паузы вкладки (> 250 мс).
 */
export function computeAverageFpsFromDeltas(deltasMs: readonly number[]): number | null {
  const valid = deltasMs.filter(
    (delta) => Number.isFinite(delta) && delta > 0 && delta < 250,
  );
  if (valid.length === 0) {
    return null;
  }
  const avgDelta = valid.reduce((acc, value) => acc + value, 0) / valid.length;
  if (avgDelta <= 0) {
    return null;
  }
  return 1000 / avgDelta;
}

/**
 * Определяет необходимость автоматического снижения числа слоёв и частиц при падении FPS ниже 40.
 */
export function shouldDowngradeForFps(
  deltasMs: readonly number[],
  thresholdFps: number = PERFORMANCE_TIER_CONFIG.fpsDowngradeThreshold,
  minSamples: number = PERFORMANCE_TIER_CONFIG.fpsSamplingMinFrames,
): boolean {
  const validCount = deltasMs.filter(
    (delta) => Number.isFinite(delta) && delta > 0 && delta < 250,
  ).length;
  if (validCount < minSamples) {
    return false;
  }
  const avgFps = computeAverageFpsFromDeltas(deltasMs);
  return avgFps !== null && avgFps < thresholdFps;
}

function hasFullscreenBlockingOverlay(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  if (Boolean(document.fullscreenElement)) {
    return true;
  }
  return Boolean(
    document.querySelector(
      '[role="dialog"][aria-modal="true"].fixed.inset-0, [data-fullscreen-overlay="true"]',
    ),
  );
}

/**
 * Хук адаптивной производительности фоновой сцены:
 * 1) автоматически включает лёгкий режим при Save-Data или слабом устройстве (с ручным переопределением);
 * 2) замеряет FPS в первые секунды работы и при < 40 FPS снижает число слоёв и частиц;
 * 3) ставит цикл на паузу при скрытии вкладки (Page Visibility API) или перекрытии полноэкранным контентом.
 */
export function usePerformanceTier(options: {
  manualIntensity: BackgroundIntensity | null;
  isAnimationActive: boolean;
}): PerformanceTierState {
  const { manualIntensity, isAnimationActive } = options;

  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [isFullscreenPaused, setIsFullscreenPaused] = useState<boolean>(() =>
    hasFullscreenBlockingOverlay(),
  );
  const [isFpsDegraded, setIsFpsDegraded] = useState<boolean>(false);

  const environment = useMemo(() => detectLowEndEnvironment(), []);
  const { intensity: effectiveIntensity, isAutoLight } = useMemo(
    () => resolveEffectiveIntensity(manualIntensity, environment),
    [manualIntensity, environment],
  );

  // Отслеживание Page Visibility API
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Отслеживание полноэкранного API и полноэкранных модальных перекрытий
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const syncFullscreen = () => {
      setIsFullscreenPaused(hasFullscreenBlockingOverlay());
    };

    document.addEventListener('fullscreenchange', syncFullscreen);

    const observer =
      typeof MutationObserver !== 'undefined' && document.body
        ? new MutationObserver(syncFullscreen)
        : null;

    if (observer && document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-modal', 'data-fullscreen-overlay'],
      });
    }

    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      observer?.disconnect();
    };
  }, []);

  // Если пользователь вручную переключил интенсивность, сбрасываем прошлую деградацию для нового замера
  useEffect(() => {
    setIsFpsDegraded(false);
  }, [manualIntensity]);

  // Замер FPS в первые секунды работы при активной анимации
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.requestAnimationFrame !== 'function' ||
      !isAnimationActive ||
      isTabHidden ||
      isFullscreenPaused ||
      effectiveIntensity === 'off' ||
      isFpsDegraded
    ) {
      return;
    }

    let rafId: number | null = null;
    let startTimestamp = 0;
    let lastTimestamp = 0;
    const deltas: number[] = [];

    const sampleFrame = (timestamp: number) => {
      if (startTimestamp === 0) {
        startTimestamp = timestamp;
        lastTimestamp = timestamp;
        rafId = window.requestAnimationFrame(sampleFrame);
        return;
      }

      const delta = timestamp - lastTimestamp;
      lastTimestamp = timestamp;
      if (delta > 0 && delta < 250) {
        deltas.push(delta);
      }

      const elapsed = timestamp - startTimestamp;
      if (
        elapsed >= PERFORMANCE_TIER_CONFIG.fpsSamplingDurationMs ||
        deltas.length >= PERFORMANCE_TIER_CONFIG.fpsSamplingMinFrames * 2
      ) {
        if (shouldDowngradeForFps(deltas)) {
          setIsFpsDegraded(true);
        }
        return;
      }

      rafId = window.requestAnimationFrame(sampleFrame);
    };

    rafId = window.requestAnimationFrame(sampleFrame);
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [
    isAnimationActive,
    isTabHidden,
    isFullscreenPaused,
    effectiveIntensity,
    isFpsDegraded,
  ]);

  return {
    effectiveIntensity,
    isAutoLight,
    isFpsDegraded,
    isTabHidden,
    isFullscreenPaused,
    isPaused: isTabHidden || isFullscreenPaused,
    environment,
  };
}
