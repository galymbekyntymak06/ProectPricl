import { useTranslation } from 'react-i18next';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'drawer';
}

/**
 * Кнопка установки веб-приложения как PWA. Отображается только когда установка доступна,
 * либо в виде подсказки для Safari на iOS после явного нажатия пользователем.
 */
export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { t } = useTranslation();
  const { canInstall, showIosHelp, setShowIosHelp, promptInstall } = usePWAInstall();

  if (!canInstall) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void promptInstall()}
        aria-label={t('pwa.installAria')}
        className={
          variant === 'drawer'
            ? 'flex min-h-11 w-full items-center justify-between rounded-lg border border-[var(--border-accent)] bg-[var(--accent-cyan-soft)] px-3 py-2 text-sm font-medium text-[var(--accent-cyan)] transition-colors hover:bg-[var(--bg-glass-hover)]'
            : 'hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-accent)] bg-[var(--accent-cyan-soft)] px-3 text-xs font-semibold text-[var(--accent-cyan)] transition-colors hover:bg-[var(--bg-glass-hover)] sm:inline-flex'
        }
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('pwa.installButton')}</span>
      </button>

      {showIosHelp && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-ios-install-title"
        >
          <div className="glass-panel w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h2
                id="pwa-ios-install-title"
                className="text-lg font-semibold text-[var(--text-primary)]"
              >
                {t('pwa.iosTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setShowIosHelp(false)}
                aria-label={t('pwa.closeHint')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('pwa.iosSteps')}
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-3 py-2.5 text-xs text-[var(--text-primary)]">
              <Share
                className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]"
                aria-hidden="true"
              />
              <span>{t('pwa.iosActionLabel')}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
