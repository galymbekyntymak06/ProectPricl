import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, Fingerprint, Info } from 'lucide-react';
import type { FingerprintReport } from '@/utils/fingerprint';

interface FingerprintPanelProps {
  report: FingerprintReport;
}

/**
 * Панель отображения вычисленного цифрового отпечатка, шкалы уникальности
 * и понятного объяснения слежки без cookies.
 */
export function FingerprintPanel({ report }: FingerprintPanelProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopyHash = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report.hash);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      setCopied(false);
    }
  };

  const levelColor =
    report.uniquenessLevel === 'high'
      ? 'var(--accent-violet)'
      : report.uniquenessLevel === 'medium'
        ? 'var(--accent-cyan)'
        : 'var(--accent-green)';

  return (
    <section
      className="glass-panel rounded-2xl p-6 sm:p-8"
      aria-labelledby="fingerprint-heading"
      data-testid="fingerprint-panel"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Левая колонка: хеш, шкала уникальности и компоненты */}
        <div className="space-y-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <Fingerprint
              className="h-5 w-5 shrink-0 text-[var(--accent-cyan)]"
              aria-hidden="true"
            />
            <h2
              id="fingerprint-heading"
              className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
            >
              {t('scanner.fingerprint.heading')}
            </h2>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {t('scanner.fingerprint.hashLabel')}
                </p>
                <p
                  className="mt-1 font-mono text-base font-semibold tracking-wide text-[var(--accent-cyan)] sm:text-lg"
                  data-testid="fingerprint-hash"
                >
                  {report.hash}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyHash}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
              >
                {copied ? (
                  <Check
                    className="h-4 w-4 text-[var(--accent-green)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy
                    className="h-4 w-4 text-[var(--text-secondary)]"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {copied
                    ? t('scanner.fingerprint.copied')
                    : t('scanner.fingerprint.copy')}
                </span>
              </button>
            </div>
          </div>

          {/* Шкала «Насколько ты уникален» */}
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {t('scanner.fingerprint.uniquenessTitle')}
              </p>
              <span
                className="font-mono text-lg font-bold tabular-nums"
                style={{ color: levelColor }}
                data-testid="fingerprint-uniqueness-value"
              >
                {report.uniquenessPercent}%
              </span>
            </div>

            <div
              className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-elevated)]"
              role="progressbar"
              aria-valuenow={report.uniquenessPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('scanner.fingerprint.uniquenessTitle')}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${report.uniquenessPercent}%`,
                  backgroundColor: levelColor,
                }}
              />
            </div>

            <p className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
              {t(`scanner.fingerprint.levels.${report.uniquenessLevel}`)}
            </p>
          </div>

          {/* Сводка источников отпечатка */}
          <dl className="grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                {t('scanner.fingerprint.canvasLabel')}
              </dt>
              <dd className="mt-1 text-xs font-medium text-[var(--text-primary)]">
                {report.canvasSupported
                  ? t('scanner.fingerprint.canvasActive')
                  : t('scanner.fingerprint.canvasUnavailable')}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                {t('scanner.fingerprint.webglLabel')}
              </dt>
              <dd className="mt-1 font-mono text-xs font-medium [overflow-wrap:anywhere] text-[var(--text-primary)]">
                {report.webglSignatureLabel === 'unavailable'
                  ? t('scanner.unavailable')
                  : report.webglSignatureLabel}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                {t('scanner.fingerprint.fontsLabel')}
              </dt>
              <dd className="mt-1 font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                {report.detectedFontsCount}
                {report.detectedFontsSample.length > 0
                  ? ` (${report.detectedFontsSample.slice(0, 3).join(', ')})`
                  : ''}
              </dd>
            </div>
          </dl>
        </div>

        {/* Правая колонка: спокойное объяснение распознавания без cookies */}
        <div className="flex flex-col justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-cyan)]">
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h3>{t('scanner.fingerprint.howItWorksTitle')}</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('scanner.fingerprint.howItWorksBody')}
          </p>
        </div>
      </div>
    </section>
  );
}
