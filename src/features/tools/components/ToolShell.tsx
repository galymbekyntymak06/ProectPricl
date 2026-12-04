import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Cpu,
  HelpCircle,
  Lock,
  MessageCircleQuestion,
  Server,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import {
  TOOLS_PRIVACY_CONFIG,
  type ToolDefinition,
} from '@/features/tools/config';
import { ToolIcon } from '@/features/tools/components/ToolIcon';
import { useToolsStore } from '@/store/useToolsStore';

interface ToolShellProps {
  tool: ToolDefinition;
  children: ReactNode;
}

/**
 * Единая оболочка для каждого практического инструмента (/tools/<name>):
 * заголовок, бейдж режима обработки, блоки «Что делает» и «Куда уходят данные»,
 * локальный помощник «Спросить ассистента» (без внешних запросов) и блок вклада в индекс приватности.
 */
export function ToolShell({ tool, children }: ToolShellProps) {
  const { t } = useTranslation();
  const [helperOpen, setHelperOpen] = useState(false);

  const completedToolIds = useToolsStore((s) => s.completedToolIds);
  const usageCounts = useToolsStore((s) => s.usageCounts);
  const recordToolUsage = useToolsStore((s) => s.recordToolUsage);

  const isCompleted = completedToolIds.includes(tool.id);
  const usageCount = usageCounts[tool.id] ?? 0;

  const title = t(`tools.items.${tool.id}.title`);
  const whatItDoes = t(`tools.items.${tool.id}.whatItDoes`);
  const dataFlow = t(`tools.items.${tool.id}.dataFlow`);
  const privacyImpact = t(`tools.items.${tool.id}.privacyImpact`);
  const helperQuestions = [
    {
      q: t(`tools.items.${tool.id}.assistantQ1`),
      a: t(`tools.items.${tool.id}.assistantA1`),
    },
    {
      q: t(`tools.items.${tool.id}.assistantQ2`),
      a: t(`tools.items.${tool.id}.assistantA2`),
    },
  ];

  const isLocalBadge = tool.processingMode === 'browser';

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <nav
        aria-label={t('tools.shell.breadcrumbsLabel')}
        className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]"
      >
        <Link
          to="/"
          className="transition-colors hover:text-[var(--accent-cyan)]"
        >
          {t('nav.home')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <Link
          to="/tools"
          className="transition-colors hover:text-[var(--accent-cyan)]"
        >
          {t('nav.tools')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="font-medium text-[var(--text-primary)]">{title}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={isLocalBadge ? 'green' : 'amber'}
              icon={
                isLocalBadge ? (
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Server className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )
              }
            >
              {isLocalBadge ? t('tools.badges.browserOnly') : t('tools.badges.consentRequired')}
            </StatusBadge>
            <StatusBadge tone="cyan">
              {t(`tools.categories.${tool.category}`)}
            </StatusBadge>
            {isCompleted ? (
              <StatusBadge
                tone="green"
                icon={<CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              >
                {t('tools.shell.completedBadge', { count: usageCount })}
              </StatusBadge>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-cyan-border)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]">
              <ToolIcon iconKey={tool.iconKey} className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {t(`tools.items.${tool.id}.shortDescription`)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CyberButton
            variant="secondary"
            size="sm"
            onClick={() => setHelperOpen((prev) => !prev)}
            aria-expanded={helperOpen}
            aria-controls="tool-assistant-panel"
            leftIcon={<MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />}
          >
            {t('tools.shell.askAssistant')}
          </CyberButton>
          <CyberButton
            to="/tools"
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            {t('tools.shell.backToHub')}
          </CyberButton>
        </div>
      </div>

      {helperOpen ? (
        <div
          id="tool-assistant-panel"
          role="region"
          aria-label={t('tools.shell.assistantPanelTitle')}
          className="mb-6 rounded-xl border border-[var(--accent-violet-border)] bg-[var(--bg-surface)] p-5 shadow-lg"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HelpCircle
                className="h-4 w-4 shrink-0 text-[var(--accent-violet)]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('tools.shell.assistantPanelTitle')}
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              {t('tools.shell.assistantLocalNote')}
            </span>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {helperQuestions.map((item) => (
              <div
                key={item.q}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-3.5"
              >
                <dt className="text-xs font-semibold text-[var(--text-primary)]">
                  {item.q}
                </dt>
                <dd className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <HudPanel padding="md">
          <div className="flex items-start gap-3">
            <Cpu
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-cyan)]"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('tools.shell.whatItDoesTitle')}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                {whatItDoes}
              </p>
            </div>
          </div>
        </HudPanel>

        <HudPanel accent={isLocalBadge ? 'green' : 'amber'} padding="md">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                isLocalBadge ? 'text-[var(--accent-green)]' : 'text-[var(--accent-amber)]'
              }`}
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('tools.shell.whereDataGoesTitle')}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                {dataFlow}
              </p>
            </div>
          </div>
        </HudPanel>
      </div>

      <div className="mb-6">{children}</div>

      <HudPanel accent="cyan" padding="md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <TrendingUp
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-cyan)]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('tools.shell.privacyImpactTitle', {
                  points: tool.privacyWeight,
                  maxBonus: TOOLS_PRIVACY_CONFIG.maxBonusPoints,
                })}
              </h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {privacyImpact}
              </p>
              {tool.checklistLinkId ? (
                <p className="text-xs font-medium text-[var(--accent-green)]">
                  {t('tools.shell.checklistSyncNote', {
                    item: t(`quest.checklist.items.${tool.checklistLinkId}.title`),
                  })}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CyberButton
              variant={isCompleted ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => recordToolUsage(tool.id)}
              leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            >
              {isCompleted
                ? t('tools.shell.practiceRecordedButton')
                : t('tools.shell.markPracticeButton')}
            </CyberButton>
            <CyberButton to="/report" variant="ghost" size="sm">
              {t('tools.shell.openReportLink')}
            </CyberButton>
          </div>
        </div>
      </HudPanel>
    </section>
  );
}
