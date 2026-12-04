import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Radar, RotateCw } from 'lucide-react';
import { FingerprintPanel } from '@/features/scanner/FingerprintPanel';
import { formatScannerItems } from '@/features/scanner/formatScannerItems';
import { PasswordCheckerBlock } from '@/features/scanner/PasswordCheckerBlock';
import { TiltDataCard } from '@/features/scanner/TiltDataCard';
import { TypingScanLog } from '@/features/scanner/TypingScanLog';
import { useBrowserInfo } from '@/hooks/useBrowserInfo';

/**
 * Страница /scanner: локальное сканирование параметров браузера, 3D-карточки и отпечаток.
 */
export function ScannerPage() {
  const { t } = useTranslation();
  const {
    status,
    browserInfo,
    fingerprint,
    typingLineKeys,
    typingStepIndex,
    typedCharsCount,
    startScan,
  } = useBrowserInfo();

  const cards = useMemo(() => {
    if (!browserInfo) {
      return [];
    }
    return formatScannerItems(browserInfo, t);
  }, [browserInfo, t]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Заголовок и заметка о локальной обработке */}
      <div className="max-w-3xl">
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--accent-green)]">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('scanner.localNotice')}</span>
        </p>

        <h1
          className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          {t('scanner.title')}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t('scanner.subtitle')}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => void startScan()}
            disabled={status === 'scanning'}
            data-testid="start-scan-button"
            className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl bg-[var(--cta-bg)] px-6 py-3 text-base font-semibold whitespace-nowrap text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {status === 'done' ? (
              <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Radar className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {status === 'scanning'
                ? t('scanner.scanningButton')
                : status === 'done'
                  ? t('scanner.rescanButton')
                  : t('scanner.startButton')}
            </span>
          </button>
        </div>
      </div>

      {/* Содержимое в зависимости от состояния сканирования */}
      <div className="mt-10 space-y-10">
        {status === 'idle' && (
          <div className="glass-panel rounded-2xl p-6 sm:p-8">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('scanner.idleHint')}
            </p>
          </div>
        )}

        {status === 'scanning' && (
          <TypingScanLog
            lineKeys={typingLineKeys}
            activeStepIndex={typingStepIndex}
            typedCharsCount={typedCharsCount}
          />
        )}

        {status === 'done' && browserInfo && fingerprint && (
          <>
            <FingerprintPanel report={fingerprint} />

            <div>
              <h2 className="mb-5 text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {t('scanner.resultsHeading')}
              </h2>

              <div
                className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
                data-testid="scanner-cards-grid"
              >
                {cards.map((item) => (
                  <TiltDataCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          </>
        )}

        <PasswordCheckerBlock />
      </div>
    </section>
  );
}
