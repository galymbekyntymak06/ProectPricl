import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Ban } from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { ToolShell } from '@/features/tools/components/ToolShell';
import { getToolBySlug } from '@/features/tools/config';
import { TOOL_IMPLEMENTATIONS } from '@/features/tools/implementations';
import { useToolsStore } from '@/store/useToolsStore';

/**
 * Страница конкретного инструмента (/tools/:toolSlug):
 * проверяет реестр и серверный feature-флаг, оборачивает интерактивную реализацию в <ToolShell>.
 */
export function ToolDetailPage() {
  const { toolSlug } = useParams<{ toolSlug: string }>();
  const { t } = useTranslation();

  const featureFlags = useToolsStore((s) => s.featureFlags);
  const loadFeatureFlags = useToolsStore((s) => s.loadFeatureFlags);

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

  const ToolImplementation = TOOL_IMPLEMENTATIONS[tool.id];

  return (
    <ToolShell tool={tool}>
      <Suspense
        fallback={
          <HudPanel padding="lg">
            <p role="status" className="text-sm text-[var(--text-secondary)]">
              {t('app.loadingRoute')}
            </p>
          </HudPanel>
        }
      >
        <ToolImplementation />
      </Suspense>
    </ToolShell>
  );
}
