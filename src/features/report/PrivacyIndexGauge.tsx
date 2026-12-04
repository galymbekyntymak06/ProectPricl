import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import type { PrivacyOverallLevel } from '@/utils/privacyIndex';

interface PrivacyIndexGaugeProps {
  score: number;
  level: PrivacyOverallLevel;
}

const LEVEL_STROKE_COLOR: Record<PrivacyOverallLevel, string> = {
  vulnerable: '#f59e0b',
  moderate: 'var(--accent-cyan)',
  protected: 'var(--accent-green)',
};

/**
 * Анимированный радиальный индикатор индекса приватности (0–100)
 * с поддержкой prefers-reduced-motion и ARIA-атрибутами шкалы meter.
 */
export function PrivacyIndexGauge({ score, level }: PrivacyIndexGaugeProps) {
  const { t } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const gradientId = useId();

  const boundedScore = Math.max(0, Math.min(100, Math.round(score)));
  const size = 216;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - boundedScore / 100);

  return (
    <div className="flex flex-col items-center">
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={boundedScore}
        aria-label={t('report.gaugeAriaLabel', { score: boundedScore })}
        className="relative flex h-52 w-52 items-center justify-center sm:h-56 sm:w-56"
      >
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full -rotate-90 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-cyan)" />
              <stop offset="55%" stopColor="var(--accent-violet)" />
              <stop offset="100%" stopColor={LEVEL_STROKE_COLOR[level]} />
            </linearGradient>
          </defs>

          {/* Декоративное пунктирное кольцо шкалы */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius - 16}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={1.5}
            strokeDasharray="4 6"
          />

          {/* Фоновая дорожка индикатора */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
          />

          {/* Заполняемая дуга индекса */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{
              strokeDashoffset: shouldReduceMotion ? targetOffset : circumference,
            }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.9,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-medium tracking-wider uppercase text-[var(--text-muted)]">
            {t('report.indexShortLabel')}
          </span>
          <span
            className="mt-0.5 text-5xl font-bold tracking-tight text-[var(--text-primary)]"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {boundedScore}
          </span>
          <span className="mt-0.5 text-xs font-medium text-[var(--text-secondary)]">
            {t('report.outOf100')}
          </span>
        </div>
      </div>
    </div>
  );
}
