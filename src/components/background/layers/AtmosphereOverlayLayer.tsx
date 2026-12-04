import {
  CANVAS_LAYER_PALETTES,
  type BackgroundMode,
  type BackgroundTheme,
  type BackgroundTone,
} from '@/components/background/config';

export interface AtmosphereOverlayLayerProps {
  mode: BackgroundMode;
  theme: BackgroundTheme;
  tone: BackgroundTone;
}

/**
 * Слой 6: декоративные детали — лёгкие сканлайны, локальный SVG-шум (без внешних запросов)
 * и мягкая виньетка по краям экрана.
 */
export function AtmosphereOverlayLayer({
  mode,
  theme,
  tone,
}: AtmosphereOverlayLayerProps) {
  const palette = CANVAS_LAYER_PALETTES[theme][tone];
  const scanlinesOpacity =
    mode === 'rich' ? 0.68 : mode === 'stream' ? 0.56 : mode === 'calm' ? 0.42 : 0.25;
  const noiseOpacity =
    theme === 'dark'
      ? mode === 'minimal'
        ? 0.018
        : 0.032
      : mode === 'minimal'
        ? 0.012
        : 0.022;

  return (
    <div
      data-testid="background-atmosphere-layer"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Горизонтальные сканлайны без потери контраста */}
      <div
        data-testid="background-scanlines"
        className="cyber-scanlines absolute inset-0 transition-opacity duration-500 ease-out"
        style={{ opacity: scanlinesOpacity }}
      />

      {/* Процедурный локальный SVG-шум (inline feTurbulence) */}
      <div
        data-testid="background-noise"
        className="cyber-noise absolute inset-0 transition-opacity duration-500 ease-out"
        style={{ opacity: noiseOpacity }}
      />

      {/* Мягкая виньетка по краям вьюпорта */}
      <div
        data-testid="background-vignette"
        className="absolute inset-0 transition-opacity duration-500 ease-out"
        style={{
          background: `radial-gradient(ellipse 84% 78% at 50% 48%, transparent 52%, ${palette.vignetteEdge} 100%)`,
        }}
      />
    </div>
  );
}
