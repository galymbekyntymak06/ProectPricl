import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type BackgroundIntensity } from '@/components/background/config';
import {
  detectLowEndEnvironment,
  resolveEffectiveIntensity,
} from '@/components/background/hooks/usePerformanceTier';
import { useAnimationPreference } from '@/hooks/useAnimationPreference';
import { useAppStore } from '@/store/useAppStore';

export interface DisplaySettingsControlsProps {
  variant?: 'popover' | 'drawer';
}

/**
 * Панель управления анимациями и интенсивностью фона:
 * «Анимации: вкл / выкл» (useAnimationPreference) и
 * «Интенсивность фона: выкл / лёгкая / полная» (с сохранением в localStorage).
 */
export function DisplaySettingsControls({
  variant = 'popover',
}: DisplaySettingsControlsProps) {
  const { t } = useTranslation();
  const { animationsEnabled, prefersReducedMotion, setAnimationsEnabled } =
    useAnimationPreference();
  const manualIntensity = useAppStore((s) => s.backgroundIntensity);
  const setBackgroundIntensity = useAppStore((s) => s.setBackgroundIntensity);

  const envLowEnd = useMemo(() => detectLowEndEnvironment(), []);
  const { intensity: activeIntensity, isAutoLight } = useMemo(
    () => resolveEffectiveIntensity(manualIntensity, envLowEnd),
    [manualIntensity, envLowEnd],
  );

  const btnHeightClass = variant === 'drawer' ? 'min-h-11' : 'min-h-9';

  const intensityOptions: ReadonlyArray<{
    value: BackgroundIntensity;
    label: string;
  }> = [
    { value: 'off', label: t('controls.intensityOff') },
    { value: 'light', label: t('controls.intensityLight') },
    { value: 'full', label: t('controls.intensityFull') },
  ];

  return (
    <div className="space-y-3">
      {/* Переключатель «Анимации: вкл / выкл» */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {t('controls.animationsLabel')}
          </span>
          <div
            role="group"
            aria-label={t('controls.animationsLabel')}
            className="inline-flex rounded-lg border border-[var(--border-subtle)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setAnimationsEnabled(true)}
              aria-pressed={animationsEnabled}
              className={`${btnHeightClass} whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors ${
                animationsEnabled
                  ? 'bg-[var(--accent-cyan)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('controls.animationsOn')}
            </button>
            <button
              type="button"
              onClick={() => setAnimationsEnabled(false)}
              aria-pressed={!animationsEnabled}
              className={`${btnHeightClass} whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors ${
                !animationsEnabled
                  ? 'bg-[var(--accent-cyan)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t('controls.animationsOff')}
            </button>
          </div>
        </div>
        {prefersReducedMotion ? (
          <p className="text-[11px] leading-snug text-[var(--text-muted)]">
            {t('controls.animationsSystemReduced')}
          </p>
        ) : null}
      </div>

      {/* Настройка «Интенсивность фона: выкл / лёгкая / полная» */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-[var(--text-secondary)]">
          {t('controls.backgroundIntensityLabel')}
        </span>
        <div
          role="group"
          aria-label={t('controls.backgroundIntensityLabel')}
          className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] p-0.5"
        >
          {intensityOptions.map((opt) => {
            const isActive = activeIntensity === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setBackgroundIntensity(opt.value)}
                aria-pressed={isActive}
                className={`${btnHeightClass} whitespace-nowrap rounded-md px-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-cyan)] text-[var(--cta-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {isAutoLight ? (
          <p className="text-[11px] leading-snug text-[var(--text-muted)]">
            {t('controls.intensityAutoLightHint')}
          </p>
        ) : null}
      </div>
    </div>
  );
}
