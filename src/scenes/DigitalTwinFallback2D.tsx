import { useTranslation } from 'react-i18next';
import { ORBIT_PACKETS } from '@/data/navigation';

interface DigitalTwinFallback2DProps {
  reason: 'reduced-motion' | 'no-webgl';
}

const PACKET_POSITIONS: Readonly<Record<(typeof ORBIT_PACKETS)[number]['id'], string>> = {
  cookies: 'top-6 left-4 sm:left-8',
  ip: 'top-8 right-4 sm:right-8',
  geolocation: 'bottom-16 left-4 sm:left-8',
  device: 'bottom-14 right-4 sm:right-8',
};

/**
 * Запасной 2D-вариант визуализации для устройств без WebGL
 * и пользователей с настройкой prefers-reduced-motion.
 */
export function DigitalTwinFallback2D({ reason }: DigitalTwinFallback2DProps) {
  const { t } = useTranslation();

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-6"
      role="img"
      aria-label={t('hero.fallbackAriaLabel')}
      data-testid="digital-twin-2d-fallback"
    >
      <svg
        viewBox="0 0 360 360"
        className="h-72 w-72 max-w-full sm:h-80 sm:w-80"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="twinGlow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="var(--accent-cyan)" stopOpacity="0.28" />
            <stop offset="65%" stopColor="var(--accent-violet)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--accent-cyan)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="twinStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-cyan)" />
            <stop offset="55%" stopColor="var(--accent-violet)" />
            <stop offset="100%" stopColor="var(--accent-green)" />
          </linearGradient>
        </defs>

        <circle cx="180" cy="180" r="150" fill="url(#twinGlow)" />

        {/* Орбитальные кольца */}
        <ellipse
          cx="180"
          cy="180"
          rx="148"
          ry="58"
          transform="rotate(-18 180 180)"
          fill="none"
          stroke="var(--accent-cyan)"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <ellipse
          cx="180"
          cy="180"
          rx="136"
          ry="52"
          transform="rotate(24 180 180)"
          fill="none"
          stroke="var(--accent-violet)"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />

        {/* Силуэт цифрового двойника из контура и точек */}
        <circle
          cx="180"
          cy="112"
          r="30"
          fill="none"
          stroke="url(#twinStroke)"
          strokeWidth="2"
          strokeDasharray="3 4"
        />
        <path
          d="M126 248 C126 196 146 164 180 164 C214 164 234 196 234 248"
          fill="none"
          stroke="url(#twinStroke)"
          strokeWidth="2"
          strokeDasharray="3 4"
        />
        <circle cx="180" cy="112" r="14" fill="var(--accent-cyan)" fillOpacity="0.22" />
        <circle cx="180" cy="204" r="22" fill="var(--accent-violet)" fillOpacity="0.16" />
      </svg>

      {/* Карточки орбитальных пакетов данных */}
      {ORBIT_PACKETS.map((packet) => (
        <div
          key={packet.id}
          className={`scene-label-chip absolute ${PACKET_POSITIONS[packet.id]} max-w-[165px] rounded-xl px-3 py-2`}
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: packet.colorHex }}
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {t(packet.labelKey)}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
            {t(packet.hintKey)}
          </p>
        </div>
      ))}

      <p className="mt-2 text-center text-xs text-[var(--text-muted)]">
        {reason === 'reduced-motion'
          ? t('hero.fallbackNoticeReducedMotion')
          : t('hero.fallbackNotice2D')}
      </p>
    </div>
  );
}
