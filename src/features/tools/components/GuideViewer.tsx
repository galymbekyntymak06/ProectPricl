import { Clock } from 'lucide-react';
import {
  RussianOnlyNote,
  StepChecklist,
  usePersistentChecks,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import type { PrivacyGuide } from '@/data/privacyGuides';

/**
 * Показывает одну пошаговую инструкцию с прогрессом, сохранённым на устройстве.
 * Монтируйте с key={guide.id}, чтобы при переключении подгружался прогресс нужной инструкции.
 */
export function GuideViewer({ guide }: { guide: PrivacyGuide }) {
  const { tx } = useLocalText();
  const { checked, toggle, reset } = usePersistentChecks(
    `privacy_twin_guide_${guide.id}`,
  );
  const done = guide.steps.filter((step) => checked[step.id]).length;
  const percent = Math.round((done / guide.steps.length) * 100);

  return (
    <div className="space-y-4">
      <RussianOnlyNote />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">{guide.title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {guide.intro}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />≈{guide.minutes}{' '}
          {tx('мин', 'min')}
        </span>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
          <span>
            {tx('Выполнено', 'Done')}: {done}/{guide.steps.length}
          </span>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer text-[var(--text-muted)] underline"
          >
            {tx('Сбросить', 'Reset')}
          </button>
        </div>
        <div
          className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-elevated)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div
            className="h-full rounded-full bg-[var(--accent-green)] transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <StepChecklist steps={guide.steps} checked={checked} onToggle={toggle} />
    </div>
  );
}
