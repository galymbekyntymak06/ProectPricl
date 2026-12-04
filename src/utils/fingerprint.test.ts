import { describe, expect, it } from 'vitest';
import {
  computeFingerprintHash,
  estimateUniquenessScore,
  type FingerprintSignals,
} from '@/utils/fingerprint';

const BASE_SIGNALS: FingerprintSignals = {
  canvasSignature: 'A1B2C3D4E5F60718',
  webglVendor: 'Google Inc.',
  webglRenderer: 'ANGLE (Intel, Mesa Intel UHD Graphics)',
  webglExtensionsCount: 28,
  installedFonts: ['Arial', 'Georgia', 'Roboto', 'Verdana'],
  screenResolution: '1920x1080',
  pixelRatio: 2,
  colorDepth: 24,
  timezone: 'Europe/Moscow',
  language: 'ru-RU, ru, en',
  platform: 'Linux x86_64',
  cpuCores: 8,
  deviceMemoryGb: 16,
  maxTouchPoints: 0,
};

describe('fingerprint.ts', () => {
  it('возвращает одинаковый хеш для идентичных входных данных', () => {
    const firstHash = computeFingerprintHash(BASE_SIGNALS);
    const secondHash = computeFingerprintHash({
      ...BASE_SIGNALS,
      // Меняем порядок шрифтов — нормализация должна сохранять стабильность хеша
      installedFonts: ['Verdana', 'Roboto', 'Georgia', 'Arial'],
    });

    expect(firstHash).toBe(secondHash);
    expect(firstHash).toMatch(/^[0-9A-F]{16}-[0-9A-F]{16}$/);
  });

  it('возвращает разный хеш при изменении параметров устройства, canvas, WebGL или шрифтов', () => {
    const baseHash = computeFingerprintHash(BASE_SIGNALS);

    const changedCanvas = computeFingerprintHash({
      ...BASE_SIGNALS,
      canvasSignature: 'FF00AA11BB22CC33',
    });
    const changedWebGL = computeFingerprintHash({
      ...BASE_SIGNALS,
      webglRenderer: 'Apple M3 GPU',
    });
    const changedFonts = computeFingerprintHash({
      ...BASE_SIGNALS,
      installedFonts: ['Arial', 'Georgia', 'Roboto'],
    });
    const changedScreen = computeFingerprintHash({
      ...BASE_SIGNALS,
      screenResolution: '2560x1440',
    });

    expect(changedCanvas).not.toBe(baseHash);
    expect(changedWebGL).not.toBe(baseHash);
    expect(changedFonts).not.toBe(baseHash);
    expect(changedScreen).not.toBe(baseHash);
  });

  it('оценивает уникальность в корректном диапазоне 15..98', () => {
    const rich = estimateUniquenessScore(BASE_SIGNALS);
    const minimal = estimateUniquenessScore({
      ...BASE_SIGNALS,
      canvasSignature: 'unavailable',
      webglRenderer: 'unavailable',
      webglExtensionsCount: 0,
      installedFonts: [],
      cpuCores: 0,
      deviceMemoryGb: 0,
      pixelRatio: 1,
      maxTouchPoints: 0,
    });

    expect(rich.percent).toBeGreaterThan(minimal.percent);
    expect(rich.percent).toBeLessThanOrEqual(98);
    expect(minimal.percent).toBeGreaterThanOrEqual(15);
  });
});
