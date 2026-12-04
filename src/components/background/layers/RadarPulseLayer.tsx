import {
  CANVAS_LAYER_PALETTES,
  type BackgroundTheme,
  type BackgroundTone,
} from '@/components/background/config';

export interface RadarPulseLayerProps {
  theme: BackgroundTheme;
  tone: BackgroundTone;
  enabled: boolean;
  animate: boolean;
}

/**
 * Слой 5: медленные расходящиеся от центра радарные кольца и импульсы.
 * Анимация построена на GPU-свойствах transform и opacity (цикл ~6.8 с, без резких вспышек).
 */
export function RadarPulseLayer({ theme, tone, enabled, animate }: RadarPulseLayerProps) {
  if (!enabled) {
    return null;
  }

  const palette = CANVAS_LAYER_PALETTES[theme][tone];
  const ringBorderColor = `rgba(${palette.radarRingRgb}, ${theme === 'dark' ? 0.24 : 0.14})`;
  const staticOpacity = theme === 'dark' ? 0.16 : 0.11;

  return (
    <div
      data-testid="background-radar-layer"
      data-animated={String(animate)}
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      {/* Первое радарное кольцо */}
      <div
        className={`absolute h-[42vmin] min-h-[260px] w-[42vmin] min-w-[260px] rounded-full border will-change-transform ${
          animate ? 'bg-radar-pulse-ring' : ''
        }`}
        style={{
          borderColor: ringBorderColor,
          opacity: animate ? undefined : staticOpacity,
        }}
      />

      {/* Второе кольцо со сдвигом фазы (не чаще одного мягкого импульса раз в ~3.4 с) */}
      {animate ? (
        <div
          className="bg-radar-pulse-ring-delayed absolute h-[42vmin] min-h-[260px] w-[42vmin] min-w-[260px] rounded-full border will-change-transform"
          style={{ borderColor: ringBorderColor }}
        />
      ) : null}
    </div>
  );
}
