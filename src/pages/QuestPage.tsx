import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { PrivacyChecklist } from '@/features/quest/PrivacyChecklist';
import { PrivacyQuestQuiz } from '@/features/quest/PrivacyQuestQuiz';

/**
 * Страница /quest: квест «Безопасный ли ты пользователь?» и чек-лист защиты из 12 пунктов.
 */
export function QuestPage() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="max-w-3xl">
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--accent-green)]">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('quest.localNotice')}</span>
        </p>

        <h1
          className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          {t('quest.pageTitle')}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t('quest.pageSubtitle')}
        </p>

        <nav
          className="mt-6 flex flex-wrap gap-3"
          aria-label={t('quest.sectionNavLabel')}
        >
          <a
            href="#privacy-quest-section"
            className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
          >
            {t('quest.navQuiz')}
          </a>
          <a
            href="#privacy-checklist-section"
            className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)]"
          >
            {t('quest.navChecklist')}
          </a>
        </nav>
      </div>

      <div className="mt-10 space-y-10">
        <PrivacyQuestQuiz />
        <PrivacyChecklist />
      </div>
    </section>
  );
}
