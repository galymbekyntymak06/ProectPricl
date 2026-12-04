import {
  BACKGROUND_PALETTES,
  type BackgroundTheme,
  type BackgroundTone,
} from '@/components/background/config';

export interface NebulaGradientLayerProps {
  theme: BackgroundTheme;
  tone: BackgroundTone;
  opacity: number;
  animate: boolean;
}

/**
 * Слой 1: глубокий базовый градиент и медленно дрейфующие цветные «туманности».
 * Анимация использует исключительно GPU-свойства transform и opacity.
 */
export function NebulaGradientLayer({
  theme,
  tone,
  opacity,
  animate,
}: NebulaGradientLayerProps) {
  const palette = BACKGROUND_PALETTES[theme][tone];

  return (
    <div
      className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out"
      style={{ opacity }}
    >
      {/* Базовый холст темы */}
      <div
        className="absolute inset-0 transition-opacity duration-500 ease-out"
        style={{ background: palette.baseGradient }}
      />

      {/* Туманность 1: верхний правый акцент */}
      <div
        data-testid="nebula-orb-primary"
        className={`absolute top-[-16%] right-[-10%] h-[58vw] max-h-[760px] min-h-[340px] w-[58vw] max-w-[760px] min-w-[340px] rounded-full will-change-transform ${
          animate ? 'bg-nebula-drift-primary' : ''
        }`}
        style={{ background: palette.primaryOrb }}
      />

      {/* Туманность 2: нижний левый фиолетовый контур */}
      <div
        data-testid="nebula-orb-secondary"
        className={`absolute bottom-[-22%] left-[-12%] h-[62vw] max-h-[820px] min-h-[360px] w-[62vw] max-w-[820px] min-w-[360px] rounded-full will-change-transform ${
          animate ? 'bg-nebula-drift-secondary' : ''
        }`}
        style={{ background: palette.secondaryOrb }}
      />

      {/* Туманность 3: мягкое центрально-боковое свечение */}
      <div
        data-testid="nebula-orb-tertiary"
        className={`absolute top-[28%] left-[18%] h-[42vw] max-h-[540px] min-h-[240px] w-[42vw] max-w-[540px] min-w-[240px] rounded-full will-change-transform ${
          animate ? 'bg-nebula-drift-tertiary' : ''
        }`}
        style={{ background: palette.tertiaryOrb }}
      />

      {/* Подсветка линии горизонта в нижней части экрана */}
      <div
        className="absolute inset-x-0 bottom-0 h-[44vh] transition-opacity duration-500 ease-out"
        style={{ background: palette.horizonGlow }}
      />
    </div>
  );
}
