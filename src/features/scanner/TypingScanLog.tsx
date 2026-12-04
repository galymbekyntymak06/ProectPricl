import { useTranslation } from 'react-i18next';
import { Terminal } from 'lucide-react';
import type { TypingLineKey } from '@/hooks/useBrowserInfo';

interface TypingScanLogProps {
  lineKeys: readonly TypingLineKey[];
  activeStepIndex: number;
  typedCharsCount: number;
}

/**
 * Экран анимации «сканирования» с эффектом печатающегося текста.
 */
export function TypingScanLog({
  lineKeys,
  activeStepIndex,
  typedCharsCount,
}: TypingScanLogProps) {
  const { t } = useTranslation();

  return (
    <div
      className="glass-panel rounded-2xl p-6 sm:p-8"
      role="status"
      aria-live="polite"
      data-testid="scanner-typing-log"
    >
      <div className="mb-4 flex items-center gap-2.5 text-sm font-semibold text-[var(--accent-cyan)]">
        <Terminal className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t('scanner.typing.heading')}</span>
      </div>

      <ul className="space-y-2.5 font-mono text-sm">
        {lineKeys.map((key, index) => {
          if (index > activeStepIndex) {
            return null;
          }
          const fullText = t(key);
          const isCurrent = index === activeStepIndex;
          const visibleText = isCurrent
            ? fullText.slice(0, Math.min(typedCharsCount, fullText.length))
            : fullText;

          return (
            <li
              key={key}
              className={
                isCurrent ? 'text-[var(--text-primary)]' : 'text-[var(--accent-green)]'
              }
            >
              <span>{visibleText}</span>
              {isCurrent && (
                <span
                  className="ml-0.5 inline-block text-[var(--accent-cyan)]"
                  aria-hidden="true"
                >
                  _
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
