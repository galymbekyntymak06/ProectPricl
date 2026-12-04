import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Ban, CheckCircle2, Lock, Wrench } from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { ToolShell } from '@/features/tools/components/ToolShell';
import { getToolBySlug } from '@/features/tools/config';
import { useToolsStore } from '@/store/useToolsStore';

/**
 * Страница конкретного инструмента (/tools/:toolSlug):
 * проверяет реестр и серверный feature-флаг, оборачивает инструмент в <ToolShell>.
 * В шаге 12.1 отображает карточку готовности модуля до подключения интерактивных экранов 12.2–12.7.
 */
export function ToolDetailPage() {
  const { toolSlug } = useParams<{ toolSlug: string }>();
  const { t } = useTranslation();

  const featureFlags = useToolsStore((s) => s.featureFlags);
  const completedToolIds = useToolsStore((s) => s.completedToolIds);
  const loadFeatureFlags = useToolsStore((s) => s.loadFeatureFlags);
  const recordToolUsage = useToolsStore((s) => s.recordToolUsage);

  useEffect(() => {
    void loadFeatureFlags();
  }, [loadFeatureFlags]);

  const tool = getToolBySlug(toolSlug);

  if (!tool) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <HudPanel padding="lg">
          <div className="space-y-4">
            <StatusBadge tone="red">404</StatusBadge>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              {t('tools.detail.notFoundTitle')}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {t('tools.detail.notFoundDescription')}
            </p>
            <CyberButton
              to="/tools"
              variant="primary"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              {t('tools.shell.backToHub')}
            </CyberButton>
          </div>
        </HudPanel>
      </section>
    );
  }

  const enabled = featureFlags[tool.id] !== false;
  if (!enabled) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <HudPanel accent="amber" padding="lg">
          <div className="space-y-4">
            <StatusBadge
              tone="red"
              icon={<Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            >
              {t('tools.badges.disabledByAdmin')}
            </StatusBadge>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              {t(`tools.items.${tool.id}.title`)}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t('tools.detail.disabledDescription')}
            </p>
            <CyberButton
              to="/tools"
              variant="secondary"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              {t('tools.shell.backToHub')}
            </CyberButton>
          </div>
        </HudPanel>
      </section>
    );
  }

  const isCompleted = completedToolIds.includes(tool.id);

  return (
    <ToolShell tool={tool}>
      <HudPanel padding="lg">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Wrench className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              <span>{t('tools.detail.workspaceReadyTitle')}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent-green)]" aria-hidden="true" />
              <span>{t('tools.detail.zeroLoggingGuarantee')}</span>
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('tools.detail.stageShellNotice', { stage: tool.targetStage })}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <CyberButton
              variant="primary"
              size="sm"
              onClick={() => recordToolUsage(tool.id)}
              leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            >
              {isCompleted
                ? t('tools.shell.practiceRecordedButton')
                : t('tools.shell.markPracticeButton')}
            </CyberButton>
            <CyberButton to="/quest#privacy-checklist-section" variant="ghost" size="sm">
              {t('tools.detail.openChecklistLink')}
            </CyberButton>
          </div>
        </div>
      </HudPanel>
    </ToolShell>
  );
}
