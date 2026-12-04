import type { HTMLAttributes } from 'react';

export type RadarTone = 'cyan' | 'green' | 'amber' | 'red' | 'violet';

export interface RadarProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  label: string;
  variant?: 'linear' | 'radial';
  tone?: RadarTone;
  showValue?: boolean;
  valueText?: string;
}

const TONE_COLOR_MAP: Record<RadarTone, string> = {
  cyan: 'var(--accent-cyan)',
  green: 'var(--accent-green)',
  amber: 'var(--accent-amber)',
  red: 'var(--accent-red)',
  violet: 'var(--accent-violet)',
};

/**
 * Индикатор прогресса в линейном или радиальном радарном виде.
 * Всегда сопровождается доступным aria-label и текстовым значением (tabular-nums).
 */
export function RadarProgress({
  value,
  max = 100,
  label,
  variant = 'linear',
  tone = 'cyan',
  showValue = true,
  valueText,
  className = '',
  ...rest
}: RadarProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = Math.round((clamped / safeMax) * 100);
  const accentColor = TONE_COLOR_MAP[tone];
  const displayValue = valueText ?? `${percent}%`;

  if (variant === 'radial') {
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (clamped / safeMax) * circumference;

    return (
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        className={`inline-flex flex-col items-center gap-[var(--space-2)] ${className}`.trim()}
        {...rest}
      >
        <div className="relative flex h-28 w-28 items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            {/* Внешняя радарная шкала */}
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="1"
              strokeDasharray="2 4"
            />
            {/* Базовый трек */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="7"
            />
            {/* Активная дуга */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={accentColor}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset var(--duration-slow) var(--ease-out-expo)',
              }}
            />
          </svg>
          {showValue ? (
            <span className="absolute font-mono text-[length:var(--font-size-lg)] font-semibold tabular-nums text-[var(--text-primary)]">
              {displayValue}
            </span>
          ) : null}
        </div>
        <span className="text-center text-[length:var(--font-size-xs)] font-medium text-[var(--text-secondary)]">
          {label}
        </span>
      </div>
    );
  }

  return (
    <div className={`w-full space-y-[var(--space-2)] ${className}`.trim()} {...rest}>
      <div className="flex items-center justify-between gap-[var(--space-3)] text-[length:var(--font-size-xs)]">
        <span className="font-medium text-[var(--text-secondary)]">{label}</span>
        {showValue ? (
          <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
            {displayValue}
          </span>
        ) : null}
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        className="relative h-2.5 w-full overflow-hidden rounded-[var(--radius-full)] border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)]"
      >
        <div
          className="h-full origin-left rounded-[var(--radius-full)]"
          style={{
            width: '100%',
            backgroundColor: accentColor,
            transform: `scaleX(${clamped / safeMax})`,
            transition: 'transform var(--duration-slow) var(--ease-out-expo)',
          }}
        />
      </div>
    </div>
  );
}
