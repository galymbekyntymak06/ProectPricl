import { describe, expect, it } from 'vitest';
import {
  BACKGROUND_MODE_CONFIGS,
  applyIntensityAndPerformance,
} from '@/components/background/config';
import {
  computeAverageFpsFromDeltas,
  detectLowEndEnvironment,
  resolveEffectiveIntensity,
  shouldDowngradeForFps,
} from '@/components/background/hooks/usePerformanceTier';

describe('usePerformanceTier — чистые функции шага 11.4', () => {
  it('определяет экономию трафика (Save-Data) и слабое устройство', () => {
    expect(detectLowEndEnvironment({ connection: { saveData: true } })).toEqual({
      isSaveData: true,
      isWeakDevice: false,
      isLowEnd: true,
    });

    expect(detectLowEndEnvironment({ hardwareConcurrency: 2, deviceMemory: 8 })).toEqual({
      isSaveData: false,
      isWeakDevice: true,
      isLowEnd: true,
    });

    expect(detectLowEndEnvironment({ hardwareConcurrency: 8, deviceMemory: 2 })).toEqual({
      isSaveData: false,
      isWeakDevice: true,
      isLowEnd: true,
    });

    expect(
      detectLowEndEnvironment({
        hardwareConcurrency: 8,
        deviceMemory: 16,
        connection: { saveData: false },
      }),
    ).toEqual({
      isSaveData: false,
      isWeakDevice: false,
      isLowEnd: false,
    });
  });

  it('автоматически выбирает лёгкий режим на Save-Data/слабом устройстве с ручным переопределением', () => {
    const lowEnv = detectLowEndEnvironment({ connection: { saveData: true } });
    expect(resolveEffectiveIntensity(null, lowEnv)).toEqual({
      intensity: 'light',
      isAutoLight: true,
    });

    expect(resolveEffectiveIntensity('full', lowEnv)).toEqual({
      intensity: 'full',
      isAutoLight: false,
    });

    expect(resolveEffectiveIntensity('off', lowEnv)).toEqual({
      intensity: 'off',
      isAutoLight: false,
    });
  });

  it('корректно считает средний FPS и срабатывает при падении ниже 40 FPS', () => {
    const smoothDeltas = Array.from({ length: 24 }, () => 16.67);
    expect(Math.round(computeAverageFpsFromDeltas(smoothDeltas) ?? 0)).toBe(60);
    expect(shouldDowngradeForFps(smoothDeltas)).toBe(false);

    const slowDeltas = Array.from({ length: 24 }, () => 34); // ~29.4 FPS
    expect(computeAverageFpsFromDeltas(slowDeltas)).toBeLessThan(40);
    expect(shouldDowngradeForFps(slowDeltas)).toBe(true);
  });

  it('снижает количество частиц и слоёв при light/degraded и отключает всё при off', () => {
    const base = BACKGROUND_MODE_CONFIGS.rich;

    const degraded = applyIntensityAndPerformance(base, 'full', true);
    expect(degraded.particleCount).toBeLessThan(base.particleCount);
    expect(degraded.networkLinksEnabled).toBe(false);
    expect(degraded.digitalRainOpacity).toBe(0);
    expect(degraded.radarEnabled).toBe(false);

    const off = applyIntensityAndPerformance(base, 'off', false);
    expect(off.containerOpacity).toBe(0);
    expect(off.particleCount).toBe(0);
    expect(off.gridOpacity).toBe(0);
    expect(off.radarEnabled).toBe(false);
  });
});
