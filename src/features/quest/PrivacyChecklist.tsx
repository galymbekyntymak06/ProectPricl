import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, ListChecks, RotateCcw } from 'lucide-react';
import { CHECKLIST_ITEMS } from '@/data/questData';
import { computeChecklistProgress } from '@/features/quest/questEngine';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useQuestStore } from '@/store/useQuestStore';

/**
 * Чек-лист защиты приватности из 12 пунктов с советом, короткой инструкцией,
 * прогресс-баром «Уровень моей приватности» и сохранением в localStorage.
 */
export function PrivacyChecklist() {
  const { t } = useTranslation();
  const prefersReducedMotion = usePrefersReducedMotion();

  const checkedIds = useQuestStore((s) => s.checkedChecklistIds);
  const toggleChecklistItem = useQuestStore((s) => s.toggleChecklistItem);
  const resetChecklist = useQuestStore((s) => s.resetChecklist);

  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({});
  const progress = computeChecklistProgress(checkedIds, CHECKLIST_ITEMS.length);

  const toggleGuide = (id: string) => {
    setExpandedGuides((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <section
      id="privacy-checklist-section"
      className="glass-panel rounded-2xl p-6 sm:p-8"
      aria-labelledby="checklist-heading"
      data-testid="privacy-checklist-section"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2.5">
            <ListChecks
              className="h-5 w-5 shrink-0 text-[var(--accent-green)]"
              aria-hidden="true"
            />
            <h2
              id="checklist-heading"
              className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
            >
              {t('quest.checklist.heading')}
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('quest.checklist.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={resetChecklist}
          disabled={progress.completedCount === 0}
          data-testid="checklist-reset-button"
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('quest.checklist.resetButton')}</span>
        </button>
      </div>

      {/* Прогресс-бар «Уровень моей приватности» */}
      <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {t('quest.checklist.progressTitle')}
          </span>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
              {t('quest.checklist.completedCount', {
                done: progress.completedCount,
                total: progress.totalCount,
              })}
            </span>
            <span
              className="font-mono text-xl font-bold text-[var(--accent-green)] tabular-nums"
              data-testid="checklist-privacy-percent"
            >
              {progress.percent}%
            </span>
          </div>
        </div>

        <div
          className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t('quest.checklist.progressTitle')}
        >
          <motion.div
            className="h-full rounded-full bg-[var(--accent-green)]"
            initial={false}
            animate={{ width: `${progress.percent}%` }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
          />
        </div>
      </div>

      {/* 12 пунктов чек-листа */}
      <ul
        className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
        data-testid="checklist-items-list"
      >
        {CHECKLIST_ITEMS.map((item) => {
          const isChecked = checkedIds.includes(item.id);
          const isGuideOpen = Boolean(expandedGuides[item.id]);
          const checkboxId = `checklist-checkbox-${item.id}`;
          const guidePanelId = `checklist-guide-${item.id}`;

          return (
            <li
              key={item.id}
              className={`rounded-xl border p-4 transition-colors ${
                isChecked
                  ? 'border-[var(--accent-green)] bg-[var(--bg-canvas-elevated)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleChecklistItem(item.id)}
                    data-testid={`checklist-toggle-${item.id}`}
                    className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] checked:border-[var(--accent-green)] checked:bg-[var(--accent-green)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                  />
                  <Check
                    className="pointer-events-none absolute h-3.5 w-3.5 text-[#04101a] opacity-0 transition-opacity peer-checked:opacity-100"
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={checkboxId}
                      className={`cursor-pointer text-sm font-semibold ${
                        isChecked
                          ? 'text-[var(--accent-green)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {t(item.titleKey)}
                    </label>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {t(`quest.checklist.categories.${item.category}`)}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {t(item.tipKey)}
                  </p>

                  <button
                    type="button"
                    onClick={() => toggleGuide(item.id)}
                    aria-expanded={isGuideOpen}
                    aria-controls={guidePanelId}
                    data-testid={`checklist-guide-btn-${item.id}`}
                    className="mt-2.5 inline-flex min-h-8 cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--accent-cyan)] hover:underline"
                  >
                    <span>
                      {isGuideOpen
                        ? t('quest.checklist.hideGuide')
                        : t('quest.checklist.showGuide')}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        isGuideOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isGuideOpen && (
                      <motion.div
                        id={guidePanelId}
                        initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={
                          prefersReducedMotion ? undefined : { opacity: 0, height: 0 }
                        }
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {t(item.guideKey)}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
