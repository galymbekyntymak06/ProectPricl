import { useTranslation } from 'react-i18next';
import { GLOBE_NODES } from '@/data/simulatorData';

interface GlobeFallback2DProps {
  reason: 'reduced-motion' | 'no-webgl';
  activeNodeIds: readonly string[];
  isPaused: boolean;
  onTogglePause: () => void;
}

const NODE_POSITIONS_2D: Readonly<Record<string, { x: number; y: number }>> = {
  'user-origin': { x: 185, y: 120 },
  'adx-eu': { x: 145, y: 82 },
  'metric-us': { x: 64, y: 128 },
  'retarget-cdn': { x: 112, y: 74 },
  'social-graph': { x: 92, y: 158 },
  'travel-bid': { x: 266, y: 204 },
  'game-telemetry': { x: 294, y: 112 },
};

/**
 * Запасной 2D-вариант глобуса передачи данных для устройств без WebGL
 * и при активной настройке prefers-reduced-motion.
 */
export function GlobeFallback2D({
  reason,
  activeNodeIds,
  isPaused,
  onTogglePause,
}: GlobeFallback2DProps) {
  const { t } = useTranslation();
  const origin = NODE_POSITIONS_2D['user-origin'];

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-5"
      role="img"
      aria-label={t('simulator.globe.fallbackAriaLabel')}
      data-testid="globe-2d-fallback"
    >
      <button
        type="button"
        onClick={onTogglePause}
        className="w-full max-w-[380px] cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent-cyan)]"
        aria-label={
          isPaused ? t('simulator.globe.resumeAction') : t('simulator.globe.pauseAction')
        }
      >
        <svg viewBox="0 0 360 300" className="h-64 w-full sm:h-72" aria-hidden="true">
          <defs>
            <radialGradient id="globe2dGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--accent-cyan)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="var(--accent-violet)" stopOpacity="0.03" />
            </radialGradient>
          </defs>

          <circle
            cx="180"
            cy="150"
            r="122"
            fill="url(#globe2dGlow)"
            stroke="var(--border-strong)"
            strokeWidth="1.2"
          />
          <ellipse
            cx="180"
            cy="150"
            rx="122"
            ry="44"
            fill="none"
            stroke="var(--accent-cyan)"
            strokeOpacity="0.22"
            strokeDasharray="4 4"
          />
          <ellipse
            cx="180"
            cy="150"
            rx="56"
            ry="122"
            fill="none"
            stroke="var(--accent-cyan)"
            strokeOpacity="0.22"
            strokeDasharray="4 4"
          />

          {/* Линии связи от пользователя к активным узлам */}
          {GLOBE_NODES.slice(1).map((node) => {
            const target = NODE_POSITIONS_2D[node.id];
            const isActive = activeNodeIds.includes(node.id);
            const ctrlX = (origin.x + target.x) * 0.5;
            const ctrlY = Math.min(origin.y, target.y) - 34;

            return (
              <path
                key={node.id}
                d={`M ${origin.x} ${origin.y} Q ${ctrlX} ${ctrlY} ${target.x} ${target.y}`}
                fill="none"
                stroke={node.colorHex}
                strokeWidth={isActive ? 2 : 1}
                strokeOpacity={isActive ? 0.85 : 0.16}
                strokeDasharray={isActive && !isPaused ? '5 4' : undefined}
              />
            );
          })}

          {/* Точки и подписи узлов */}
          {GLOBE_NODES.map((node) => {
            const pt = NODE_POSITIONS_2D[node.id];
            const isActive = node.kind === 'user' || activeNodeIds.includes(node.id);
            return (
              <g key={node.id} opacity={isActive ? 1 : 0.35}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={node.kind === 'user' ? 6.5 : 5}
                  fill={node.colorHex}
                />
                <text
                  x={pt.x}
                  y={pt.y - 10}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="9.5"
                  fontFamily="monospace"
                >
                  {t(node.labelKey)}
                </text>
              </g>
            );
          })}
        </svg>
      </button>

      <p className="mt-2 text-center text-xs text-[var(--text-muted)]">
        {reason === 'reduced-motion'
          ? t('hero.fallbackNoticeReducedMotion')
          : t('hero.fallbackNotice2D')}
      </p>
    </div>
  );
}
