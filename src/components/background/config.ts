import { PRIVACY_LEVEL_THRESHOLDS } from '@/utils/privacyIndex';

/** Режимы насыщенности фона в зависимости от текущего маршрута приложения */
export type BackgroundMode = 'rich' | 'stream' | 'calm' | 'minimal';

/** Контекстная цветовая схема фона (дублируется статусами интерфейса, а не только цветом) */
export type BackgroundTone = 'cyan' | 'green' | 'amber';

/** Активная тема оформления */
export type BackgroundTheme = 'dark' | 'light';

/** Пользовательская или автоматическая интенсивность фона */
export type BackgroundIntensity = 'off' | 'light' | 'full';

export interface BackgroundModeConfig {
  mode: BackgroundMode;
  /** Общая прозрачность сцены для плавных переходов между маршрутами (<= 600 мс) */
  containerOpacity: number;
  /** Прозрачность слоя цветных туманностей */
  nebulaOpacity: number;
  /** Целевая плотность сетки-чертежа (0..1) */
  gridOpacity: number;
  /** Целевое число частиц данных для десктопа (80–150 для активных режимов) */
  particleCount: number;
  /** Соединять ли близкие частицы тонкими сетевыми линиями */
  networkLinksEnabled: boolean;
  /** Прозрачность цифрового дождя (<= 0.12, используется на шаге 11.3) */
  digitalRainOpacity: number;
  /** Включены ли радарные импульсы (используется на шаге 11.3) */
  radarEnabled: boolean;
}

/**
 * Конфигурация плотностей, скоростей и прозрачностей по режимам страниц.
 * Все значения сбалансированы так, чтобы не снижать читаемость текста ниже WCAG AA (4.5:1).
 */
export const BACKGROUND_MODE_CONFIGS: Record<BackgroundMode, BackgroundModeConfig> = {
  rich: {
    mode: 'rich',
    containerOpacity: 1,
    nebulaOpacity: 0.92,
    gridOpacity: 0.9,
    particleCount: 132,
    networkLinksEnabled: true,
    digitalRainOpacity: 0.1,
    radarEnabled: true,
  },
  stream: {
    mode: 'stream',
    containerOpacity: 0.94,
    nebulaOpacity: 0.72,
    gridOpacity: 0.78,
    particleCount: 108,
    networkLinksEnabled: true,
    digitalRainOpacity: 0.06,
    radarEnabled: false,
  },
  calm: {
    mode: 'calm',
    containerOpacity: 0.84,
    nebulaOpacity: 0.56,
    gridOpacity: 0.36,
    particleCount: 44,
    networkLinksEnabled: false,
    digitalRainOpacity: 0,
    radarEnabled: false,
  },
  minimal: {
    mode: 'minimal',
    containerOpacity: 0.68,
    nebulaOpacity: 0.36,
    gridOpacity: 0.24,
    particleCount: 0,
    networkLinksEnabled: false,
    digitalRainOpacity: 0,
    radarEnabled: false,
  },
};

export interface NebulaPalette {
  baseGradient: string;
  primaryOrb: string;
  secondaryOrb: string;
  tertiaryOrb: string;
  horizonGlow: string;
}

/**
 * Цельные палитры базового градиента и туманностей через дизайн-токены
 * отдельно для тёмной (#05070D) и светлой темы (без инверсии).
 */
export const BACKGROUND_PALETTES: Record<
  BackgroundTheme,
  Record<BackgroundTone, NebulaPalette>
> = {
  dark: {
    cyan: {
      baseGradient: 'linear-gradient(160deg, #05070d 0%, #070c17 52%, #050811 100%)',
      primaryOrb:
        'radial-gradient(circle at center, rgba(34, 211, 238, 0.22) 0%, rgba(34, 211, 238, 0.07) 42%, transparent 72%)',
      secondaryOrb:
        'radial-gradient(circle at center, rgba(167, 139, 250, 0.2) 0%, rgba(167, 139, 250, 0.06) 46%, transparent 74%)',
      tertiaryOrb:
        'radial-gradient(circle at center, rgba(52, 211, 153, 0.14) 0%, rgba(52, 211, 153, 0.04) 48%, transparent 74%)',
      horizonGlow:
        'linear-gradient(to top, rgba(34, 211, 238, 0.11) 0%, transparent 58%)',
    },
    green: {
      baseGradient: 'linear-gradient(160deg, #05070d 0%, #061116 52%, #050910 100%)',
      primaryOrb:
        'radial-gradient(circle at center, rgba(52, 211, 153, 0.23) 0%, rgba(52, 211, 153, 0.08) 44%, transparent 74%)',
      secondaryOrb:
        'radial-gradient(circle at center, rgba(34, 211, 238, 0.16) 0%, rgba(34, 211, 238, 0.05) 46%, transparent 74%)',
      tertiaryOrb:
        'radial-gradient(circle at center, rgba(167, 139, 250, 0.12) 0%, rgba(167, 139, 250, 0.03) 48%, transparent 74%)',
      horizonGlow:
        'linear-gradient(to top, rgba(52, 211, 153, 0.11) 0%, transparent 58%)',
    },
    amber: {
      baseGradient: 'linear-gradient(160deg, #05070d 0%, #100d14 52%, #060811 100%)',
      primaryOrb:
        'radial-gradient(circle at center, rgba(251, 191, 36, 0.19) 0%, rgba(251, 191, 36, 0.06) 44%, transparent 74%)',
      secondaryOrb:
        'radial-gradient(circle at center, rgba(167, 139, 250, 0.15) 0%, rgba(167, 139, 250, 0.04) 46%, transparent 74%)',
      tertiaryOrb:
        'radial-gradient(circle at center, rgba(34, 211, 238, 0.11) 0%, rgba(34, 211, 238, 0.03) 48%, transparent 74%)',
      horizonGlow: 'linear-gradient(to top, rgba(251, 191, 36, 0.1) 0%, transparent 58%)',
    },
  },
  light: {
    cyan: {
      baseGradient: 'linear-gradient(160deg, #f2f6fb 0%, #e7eef7 55%, #edf3fa 100%)',
      primaryOrb:
        'radial-gradient(circle at center, rgba(14, 116, 144, 0.14) 0%, rgba(14, 116, 144, 0.05) 46%, transparent 74%)',
      secondaryOrb:
        'radial-gradient(circle at center, rgba(109, 40, 217, 0.1) 0%, rgba(109, 40, 217, 0.03) 48%, transparent 74%)',
      tertiaryOrb:
        'radial-gradient(circle at center, rgba(4, 120, 87, 0.09) 0%, rgba(4, 120, 87, 0.02) 50%, transparent 74%)',
      horizonGlow:
        'linear-gradient(to top, rgba(14, 116, 144, 0.08) 0%, transparent 56%)',
    },
    green: {
      baseGradient: 'linear-gradient(160deg, #f1f7f5 0%, #e5f0ec 55%, #eef5f2 100%)',
      primaryOrb:
        'radial-gradient(circle at center, rgba(4, 120, 87, 0.15) 0%, rgba(4, 120, 87, 0.05) 46%, transparent 74%)',
      secondaryOrb:
        'radial-gradient(circle at center, rgba(14, 116, 144, 0.1) 0%, rgba(14, 116, 144, 0.03) 48%, transparent 74%)',
      tertiaryOrb:
        'radial-gradient(circle at center, rgba(109, 40, 217, 0.07) 0%, rgba(109, 40, 217, 0.02) 50%, transparent 74%)',
      horizonGlow: 'linear-gradient(to top, rgba(4, 120, 87, 0.08) 0%, transparent 56%)',
    },
    amber: {
      baseGradient: 'linear-gradient(160deg, #f6f4ef 0%, #f1ece2 55%, #f5f2eb 100%)',
      primaryOrb:
        'radial-gradient(circle at center, rgba(180, 83, 9, 0.13) 0%, rgba(180, 83, 9, 0.04) 46%, transparent 74%)',
      secondaryOrb:
        'radial-gradient(circle at center, rgba(109, 40, 217, 0.08) 0%, rgba(109, 40, 217, 0.02) 48%, transparent 74%)',
      tertiaryOrb:
        'radial-gradient(circle at center, rgba(14, 116, 144, 0.07) 0%, rgba(14, 116, 144, 0.02) 50%, transparent 74%)',
      horizonGlow: 'linear-gradient(to top, rgba(180, 83, 9, 0.07) 0%, transparent 56%)',
    },
  },
};

export interface CanvasLayerPalette {
  gridStrokeRgb: string;
  gridHorizonRgb: string;
  gridLineAlpha: number;
  particlePrimaryRgb: string;
  particleSecondaryRgb: string;
  particleAlphaScale: number;
  linkStrokeRgb: string;
  linkMaxAlpha: number;
  glowBlurPx: number;
  rainRgb: string;
  radarRingRgb: string;
  vignetteEdge: string;
}

/**
 * Палитры для 2D-канваса (сетка-чертёж, сеть частиц, цифровой дождь) и радарно-виньеточных слоёв.
 * В светлой теме применяются приглушённые серо-синие/бирюзовые линии и тёмные частицы с низкой прозрачностью.
 */
export const CANVAS_LAYER_PALETTES: Record<
  BackgroundTheme,
  Record<BackgroundTone, CanvasLayerPalette>
> = {
  dark: {
    cyan: {
      gridStrokeRgb: '34, 211, 238',
      gridHorizonRgb: '167, 139, 250',
      gridLineAlpha: 0.19,
      particlePrimaryRgb: '34, 211, 238',
      particleSecondaryRgb: '167, 139, 250',
      particleAlphaScale: 0.85,
      linkStrokeRgb: '56, 189, 248',
      linkMaxAlpha: 0.22,
      glowBlurPx: 8,
      rainRgb: '34, 211, 238',
      radarRingRgb: '34, 211, 238',
      vignetteEdge: 'rgba(2, 4, 10, 0.56)',
    },
    green: {
      gridStrokeRgb: '52, 211, 153',
      gridHorizonRgb: '34, 211, 238',
      gridLineAlpha: 0.19,
      particlePrimaryRgb: '52, 211, 153',
      particleSecondaryRgb: '34, 211, 238',
      particleAlphaScale: 0.85,
      linkStrokeRgb: '52, 211, 153',
      linkMaxAlpha: 0.22,
      glowBlurPx: 8,
      rainRgb: '52, 211, 153',
      radarRingRgb: '52, 211, 153',
      vignetteEdge: 'rgba(2, 6, 10, 0.54)',
    },
    amber: {
      gridStrokeRgb: '251, 191, 36',
      gridHorizonRgb: '167, 139, 250',
      gridLineAlpha: 0.17,
      particlePrimaryRgb: '251, 191, 36',
      particleSecondaryRgb: '167, 139, 250',
      particleAlphaScale: 0.82,
      linkStrokeRgb: '251, 191, 36',
      linkMaxAlpha: 0.2,
      glowBlurPx: 7,
      rainRgb: '251, 191, 36',
      radarRingRgb: '251, 191, 36',
      vignetteEdge: 'rgba(6, 5, 11, 0.54)',
    },
  },
  light: {
    cyan: {
      gridStrokeRgb: '14, 116, 144',
      gridHorizonRgb: '71, 85, 105',
      gridLineAlpha: 0.12,
      particlePrimaryRgb: '15, 23, 42',
      particleSecondaryRgb: '14, 116, 144',
      particleAlphaScale: 0.36,
      linkStrokeRgb: '51, 65, 85',
      linkMaxAlpha: 0.11,
      glowBlurPx: 0,
      rainRgb: '15, 23, 42',
      radarRingRgb: '14, 116, 144',
      vignetteEdge: 'rgba(15, 23, 42, 0.08)',
    },
    green: {
      gridStrokeRgb: '4, 120, 87',
      gridHorizonRgb: '51, 65, 85',
      gridLineAlpha: 0.12,
      particlePrimaryRgb: '15, 23, 42',
      particleSecondaryRgb: '4, 120, 87',
      particleAlphaScale: 0.36,
      linkStrokeRgb: '4, 120, 87',
      linkMaxAlpha: 0.11,
      glowBlurPx: 0,
      rainRgb: '4, 120, 87',
      radarRingRgb: '4, 120, 87',
      vignetteEdge: 'rgba(15, 23, 42, 0.08)',
    },
    amber: {
      gridStrokeRgb: '180, 83, 9',
      gridHorizonRgb: '71, 85, 105',
      gridLineAlpha: 0.11,
      particlePrimaryRgb: '30, 41, 59',
      particleSecondaryRgb: '180, 83, 9',
      particleAlphaScale: 0.34,
      linkStrokeRgb: '120, 53, 15',
      linkMaxAlpha: 0.1,
      glowBlurPx: 0,
      rainRgb: '120, 53, 15',
      radarRingRgb: '180, 83, 9',
      vignetteEdge: 'rgba(30, 41, 59, 0.08)',
    },
  },
};

/** Физические и производительные константы Canvas-слоёв */
export const CANVAS_PHYSICS_CONFIG = {
  maxDevicePixelRatio: 2,
  resizeDebounceMs: 140,
  gridScrollSpeed: 0.18,
  gridHorizonRatio: 0.44,
  gridDepthRows: 14,
  gridRadialColumns: 18,
  particleMinSpeedY: 10,
  particleMaxSpeedY: 26,
  particleDriftAmplitudeX: 8,
  particleLinkDistance: 122,
  particleMaxLinksPerNode: 3,
  mouseRepulsionRadius: 135,
  mouseRepulsionStrength: 72,
  gyroShiftStrength: 16,
  maxDigitalRainOpacity: 0.12,
  rainColumnSpacingPx: 96,
  rainMaxColumns: 15,
} as const;

/**
 * Определяет режим фона по текущему маршруту.
 */
export function resolveBackgroundMode(pathname: string): BackgroundMode {
  const normalized = pathname.trim().toLowerCase() || '/';
  if (normalized === '/') {
    return 'rich';
  }
  if (normalized.startsWith('/scanner') || normalized.startsWith('/simulator')) {
    return 'stream';
  }
  if (
    normalized === '/tools' ||
    normalized === '/tools/' ||
    normalized.startsWith('/quest') ||
    normalized.startsWith('/checklist')
  ) {
    return 'calm';
  }
  return 'minimal';
}

/**
 * Подбирает контекстный оттенок фона на основе индекса приватности пользователя:
 * по умолчанию — cyan, высокий индекс (>= 75) — green, низкий (< 40 при наличии данных) — amber.
 */
export function resolveBackgroundTone(
  privacyScore: number,
  hasPrivacySignal: boolean,
): BackgroundTone {
  if (!hasPrivacySignal) {
    return 'cyan';
  }
  if (privacyScore >= PRIVACY_LEVEL_THRESHOLDS.protectedMin) {
    return 'green';
  }
  if (privacyScore < PRIVACY_LEVEL_THRESHOLDS.moderateMin) {
    return 'amber';
  }
  return 'cyan';
}

/** Пороги адаптивного снижения нагрузки фона (Save-Data, слабые устройства, просадка FPS < 40) */
export const PERFORMANCE_TIER_CONFIG = {
  fpsDowngradeThreshold: 40,
  fpsSamplingMinFrames: 18,
  fpsSamplingDurationMs: 2200,
  lowEndMaxCores: 2,
  lowEndMaxMemoryGb: 2,
} as const;

/**
 * Применяет пользовательскую/автоматическую интенсивность фона и защиту от просадки FPS (< 40 FPS)
 * поверх базовой конфигурации маршрута.
 */
export function applyIntensityAndPerformance(
  baseConfig: BackgroundModeConfig,
  intensity: BackgroundIntensity,
  isFpsDegraded: boolean,
): BackgroundModeConfig {
  if (intensity === 'off') {
    return {
      ...baseConfig,
      containerOpacity: 0,
      nebulaOpacity: 0,
      gridOpacity: 0,
      particleCount: 0,
      networkLinksEnabled: false,
      digitalRainOpacity: 0,
      radarEnabled: false,
    };
  }

  if (intensity === 'light' || isFpsDegraded) {
    const bothLimited = intensity === 'light' && isFpsDegraded;
    const reducedParticleCount =
      bothLimited || baseConfig.particleCount <= 0
        ? 0
        : Math.max(20, Math.min(48, Math.round(baseConfig.particleCount * 0.4)));

    return {
      ...baseConfig,
      containerOpacity: Number((baseConfig.containerOpacity * 0.88).toFixed(2)),
      nebulaOpacity: Number((baseConfig.nebulaOpacity * 0.72).toFixed(2)),
      gridOpacity: Number((baseConfig.gridOpacity * 0.62).toFixed(2)),
      particleCount: reducedParticleCount,
      networkLinksEnabled: false,
      digitalRainOpacity: 0,
      radarEnabled: false,
    };
  }

  return baseConfig;
}
