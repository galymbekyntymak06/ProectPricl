import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

/**
 * Компактное уведомление об автономной работе PWA при отсутствии интернета.
 */
export function OfflineIndicator() {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[var(--border-accent)] bg-[var(--accent-cyan-soft)] px-4 py-2 text-center text-xs font-medium text-[var(--text-primary)]"
    >
      <span className="inline-flex items-center justify-center gap-2">
        <WifiOff
          className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]"
          aria-hidden="true"
        />
        <span>{t('pwa.offlineNotice')}</span>
      </span>
    </div>
  );
}
