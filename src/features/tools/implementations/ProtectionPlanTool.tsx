import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Check, Printer } from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import {
  SectionTitle,
  cardClass,
  usePersistentChecks,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import { CHECKLIST_ITEMS, QUEST_QUESTIONS } from '@/data/questData';
import { useQuestStore } from '@/store/useQuestStore';
import { useToolsStore } from '@/store/useToolsStore';

type Horizon = 7 | 30;
type Priority = 'high' | 'medium' | 'low';

interface PlanTask {
  id: string;
  title: string;
  body: string;
  priority: Priority;
  link?: { to: string; label: string };
  /** Задачи из чек-листа синхронизируются с общим чек-листом квеста */
  checklistId?: string;
}

const HIGH_PRIORITY_CHECKLIST = new Set([
  'passwordManager',
  'twoFactorAuth',
  'lockScreen',
  'browserUpdates',
  'loanBan',
]);
const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function chunk<T>(items: T[], buckets: number): T[][] {
  const result: T[][] = Array.from({ length: buckets }, () => []);
  items.forEach((item, index) => {
    result[
      Math.min(buckets - 1, Math.floor((index * buckets) / Math.max(items.length, 1)))
    ].push(item);
  });
  return result;
}

export function ProtectionPlanTool() {
  const { t } = useTranslation();
  const { tx } = useLocalText();
  const [horizon, setHorizon] = useState<Horizon>(7);
  const answers = useQuestStore((s) => s.answers);
  const checkedChecklistIds = useQuestStore((s) => s.checkedChecklistIds);
  const toggleChecklistItem = useQuestStore((s) => s.toggleChecklistItem);
  const completedToolIds = useToolsStore((s) => s.completedToolIds);
  const { checked, toggle } = usePersistentChecks('privacy_twin_protection_plan');

  const tasks = useMemo<PlanTask[]>(() => {
    const list: PlanTask[] = [];

    for (const item of CHECKLIST_ITEMS) {
      list.push({
        id: `checklist-${item.id}`,
        checklistId: item.id,
        title: t(item.titleKey),
        body: t(item.guideKey),
        priority: HIGH_PRIORITY_CHECKLIST.has(item.id) ? 'high' : 'medium',
      });
    }

    for (const question of QUEST_QUESTIONS) {
      const chosen = answers[question.id];
      const option = question.options.find((opt) => opt.id === chosen);
      if (option && option.points < 10) {
        list.push({
          id: `quest-${question.id}`,
          title: tx(
            `Разобрать ситуацию: ${t(question.titleKey)}`,
            `Review the scenario: ${t(question.titleKey)}`,
          ),
          body: t(
            question.options.find((opt) => opt.points === 10)?.explanationKey ?? '',
          ),
          priority: 'medium',
          link: {
            to: '/quest#privacy-quest-section',
            label: tx('Открыть квест', 'Open the quest'),
          },
        });
      }
    }

    if (!completedToolIds.includes('hacked-wizard')) {
      list.push({
        id: 'tool-hacked-wizard',
        title: tx(
          'Заранее изучить план «Меня взломали»',
          'Read the “I got hacked” plan in advance',
        ),
        body: tx(
          'В стрессовой ситуации проще действовать по готовому списку. Запишите короткие номера своего банка.',
          'Under stress it is easier to follow a ready list. Note your bank’s short number.',
        ),
        priority: 'medium',
        link: {
          to: '/tools/hacked-wizard',
          label: tx('Открыть мастер', 'Open the wizard'),
        },
      });
    }
    if (!completedToolIds.includes('exif-cleaner')) {
      list.push({
        id: 'tool-exif',
        title: tx(
          'Отключить геотеги в камере телефона',
          'Turn off location tags in the camera',
        ),
        body: tx(
          'И проверить одно своё фото в инструменте очистки метаданных.',
          'And check one of your photos in the metadata cleaner.',
        ),
        priority: 'low',
        link: { to: '/tools/exif-cleaner', label: tx('Очистка EXIF', 'EXIF cleaner') },
      });
    }
    list.push({
      id: 'family-code-word',
      title: tx('Договориться с семьёй о кодовом слове', 'Agree on a family code word'),
      body: tx(
        'Защита от звонков с поддельным голосом родственника.',
        'Protects against calls with a faked relative’s voice.',
      ),
      priority: 'medium',
      link: { to: '/tools/parents-mode', label: tx('Памятка для семьи', 'Family guide') },
    });
    list.push({
      id: 'deletion-request',
      title: tx(
        'Отозвать согласие у одного навязчивого сервиса',
        'Withdraw consent from one pushy service',
      ),
      body: tx(
        'Например, у МФО или магазина, который присылает рассылки и звонит.',
        'For example a lender or shop that keeps calling and mailing.',
      ),
      priority: 'low',
      link: {
        to: '/tools/deletion-request',
        label: tx('Шаблон обращения', 'Request template'),
      },
    });

    return list.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }, [answers, completedToolIds, t, tx]);

  const isDone = (task: PlanTask) =>
    task.checklistId
      ? checkedChecklistIds.includes(task.checklistId)
      : Boolean(checked[task.id]);
  const toggleTask = (task: PlanTask) => {
    if (task.checklistId) toggleChecklistItem(task.checklistId);
    else toggle(task.id);
  };

  const open: PlanTask[] = tasks.filter((task: PlanTask) => !isDone(task));
  const doneCount = tasks.length - open.length;
  const buckets = horizon === 7 ? 7 : 4;
  const grouped: PlanTask[][] = chunk<PlanTask>(open, buckets);
  const bucketLabel = (index: number) =>
    horizon === 7
      ? tx(`День ${index + 1}`, `Day ${index + 1}`)
      : tx(`Неделя ${index + 1}`, `Week ${index + 1}`);

  const priorityBadge = (priority: Priority) =>
    priority === 'high' ? (
      <StatusBadge tone="red">{tx('Важно', 'High')}</StatusBadge>
    ) : priority === 'medium' ? (
      <StatusBadge tone="amber">{tx('Средне', 'Medium')}</StatusBadge>
    ) : (
      <StatusBadge tone="neutral">{tx('Можно позже', 'Later')}</StatusBadge>
    );

  return (
    <HudPanel padding="lg">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={tx('Срок плана', 'Plan length')}
          >
            {([7, 30] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={horizon === value}
                onClick={() => setHorizon(value)}
                className={`min-h-10 cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold ${
                  horizon === value
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {value === 7
                  ? tx('План на 7 дней', '7-day plan')
                  : tx('План на 30 дней', '30-day plan')}
              </button>
            ))}
          </div>
          <CyberButton
            variant="ghost"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
          >
            {tx('Распечатать', 'Print')}
          </CyberButton>
        </div>

        <p className={`${cardClass} text-sm text-[var(--text-secondary)]`}>
          {tx(
            `План собран из вашего чек-листа и ответов в квесте. Выполнено ${doneCount} из ${tasks.length}. Отметки пунктов чек-листа синхронизируются с разделом «Квест», всё хранится только на этом устройстве.`,
            `The plan is built from your checklist and quest answers. ${doneCount} of ${tasks.length} done. Checklist items sync with the Quest page; everything stays on this device.`,
          )}
        </p>

        {open.length === 0 ? (
          <p className="text-sm font-semibold text-[var(--accent-green)]">
            {tx(
              'Все шаги выполнены — отличная защита!',
              'All steps done — great protection!',
            )}
          </p>
        ) : (
          <div className="space-y-5">
            {grouped.map((group, index) =>
              group.length > 0 ? (
                <section key={bucketLabel(index)} className="space-y-2">
                  <SectionTitle>{bucketLabel(index)}</SectionTitle>
                  <ul className="space-y-2">
                    {group.map((task) => (
                      <li key={task.id} className={`${cardClass} flex items-start gap-3`}>
                        <button
                          type="button"
                          onClick={() => toggleTask(task)}
                          aria-label={tx(
                            `Отметить выполненным: ${task.title}`,
                            `Mark done: ${task.title}`,
                          )}
                          className="mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--border-strong)] hover:border-[var(--accent-green)]"
                        >
                          <Check
                            className="h-4 w-4 opacity-0 hover:opacity-60"
                            aria-hidden="true"
                          />
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {task.title}
                            </p>
                            {priorityBadge(task.priority)}
                          </div>
                          {task.body ? (
                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {task.body}
                            </p>
                          ) : null}
                          {task.link ? (
                            <Link
                              to={task.link.to}
                              className="text-xs font-semibold text-[var(--accent-cyan)] underline underline-offset-2"
                            >
                              {task.link.label}
                            </Link>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null,
            )}
          </div>
        )}
      </div>
    </HudPanel>
  );
}
