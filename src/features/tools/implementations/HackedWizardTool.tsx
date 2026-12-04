import { useState } from 'react';
import { Phone } from 'lucide-react';
import { HudPanel } from '@/components/ui';
import {
  RussianOnlyNote,
  SectionTitle,
  StepChecklist,
  cardClass,
  usePersistentChecks,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import {
  INCIDENT_SCENARIOS,
  type IncidentId,
  type IncidentScenario,
} from '@/data/hackedWizard';

const EMERGENCY_CONTACTS = [
  { number: '102', label: 'Полиция' },
  { number: '116', label: 'Единый номер помощи' },
  { number: '1477', label: 'Нацбанк' },
  { number: '1400', label: 'KZ-CERT' },
] as const;

/** План по выбранному сценарию; отдельный компонент, чтобы отметки загружались для каждого сценария */
function ScenarioPlan({ scenario }: { scenario: IncidentScenario }) {
  const { tx } = useLocalText();
  const { checked, toggle, reset } = usePersistentChecks(
    `privacy_twin_incident_${scenario.id}`,
  );
  const doneCount = scenario.steps.filter((step) => checked[step.id]).length;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle>
          {tx('План действий', 'Action plan')}: {doneCount}/{scenario.steps.length}
        </SectionTitle>
        <button
          type="button"
          onClick={reset}
          className="cursor-pointer text-xs text-[var(--text-muted)] underline"
        >
          {tx('Сбросить отметки', 'Reset')}
        </button>
      </div>
      <StepChecklist steps={scenario.steps} checked={checked} onToggle={toggle} />
    </section>
  );
}

export function HackedWizardTool() {
  const { tx } = useLocalText();
  const [scenarioId, setScenarioId] = useState<IncidentId | null>(null);
  const scenario = INCIDENT_SCENARIOS.find((item) => item.id === scenarioId) ?? null;

  return (
    <HudPanel padding="lg">
      <div className="space-y-6">
        <div
          className="flex flex-wrap gap-2"
          aria-label={tx('Экстренные номера', 'Emergency numbers')}
        >
          {EMERGENCY_CONTACTS.map((contact) => (
            <a
              key={contact.number}
              href={`tel:${contact.number}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--accent-red-border)] bg-[var(--accent-red-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-red)]"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              {contact.number} · {contact.label}
            </a>
          ))}
        </div>

        <section className="space-y-3">
          <SectionTitle>{tx('Что случилось?', 'What happened?')}</SectionTitle>
          <RussianOnlyNote />
          <div className="grid gap-3 sm:grid-cols-2">
            {INCIDENT_SCENARIOS.map((item) => {
              const active = item.id === scenarioId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScenarioId(item.id)}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] hover:border-[var(--accent-cyan-border)]'
                  }`}
                >
                  <span className="block text-sm font-bold text-[var(--text-primary)]">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-xs text-[var(--text-secondary)]">
                    {item.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {scenario ? (
          <ScenarioPlan key={scenario.id} scenario={scenario} />
        ) : (
          <p className={`${cardClass} text-sm text-[var(--text-secondary)]`}>
            {tx(
              'Выберите ситуацию — появится пошаговый план. Отметки сохраняются только на этом устройстве.',
              'Choose a situation to see a step-by-step plan. Progress is saved only on this device.',
            )}
          </p>
        )}
      </div>
    </HudPanel>
  );
}
