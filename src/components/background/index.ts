export { BackgroundStaticFallback } from '@/components/background/BackgroundStaticFallback';
export {
  BACKGROUND_MODE_CONFIGS,
  BACKGROUND_PALETTES,
  CANVAS_LAYER_PALETTES,
  CANVAS_PHYSICS_CONFIG,
  PERFORMANCE_TIER_CONFIG,
  applyIntensityAndPerformance,
  resolveBackgroundMode,
  resolveBackgroundTone,
  type BackgroundIntensity,
  type BackgroundMode,
  type BackgroundModeConfig,
  type BackgroundTheme,
  type BackgroundTone,
  type CanvasLayerPalette,
} from '@/components/background/config';
export {
  useBackgroundMode,
  type BackgroundModeState,
} from '@/components/background/hooks/useBackgroundMode';
export {
  computeAverageFpsFromDeltas,
  detectLowEndEnvironment,
  resolveEffectiveIntensity,
  shouldDowngradeForFps,
  usePerformanceTier,
  type LowEndEnvironmentInfo,
  type PerformanceTierState,
} from '@/components/background/hooks/usePerformanceTier';
export { AtmosphereOverlayLayer } from '@/components/background/layers/AtmosphereOverlayLayer';
export { CanvasNetworkLayer } from '@/components/background/layers/CanvasNetworkLayer';
export { NebulaGradientLayer } from '@/components/background/layers/NebulaGradientLayer';
export { RadarPulseLayer } from '@/components/background/layers/RadarPulseLayer';
export {
  clampDevicePixelRatio,
  clampDigitalRainOpacity,
  computeResponsiveParticleCount,
  createDigitalRainColumns,
  createParticles,
  stepDigitalRainColumns,
  stepParticles,
  type DataParticle,
  type DigitalRainColumn,
  type GyroOffsetState,
  type PointerForceState,
} from '@/components/background/utils/particles';
