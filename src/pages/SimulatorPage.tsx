import { useTranslation } from 'react-i18next';
import { Globe, Layers, Lock, Network } from 'lucide-react';
import { DataPathTab } from '@/features/simulator/DataPathTab';
import { FilterBubbleTab } from '@/features/simulator/FilterBubbleTab';
import { TrackingSimulatorTab } from '@/features/simulator/TrackingSimulatorTab';
import { useSimulatorStore, type SimulatorTabId } from '@/store/useSimulatorStore';

const TABS: readonly {
  id: SimulatorTabId;
  labelKey: string;
  icon: typeof Globe;
}[] = [
  { id: 'dataPath', labelKey: 'simulator.tabs.dataPath', icon: Globe },
  { id: 'tracking', labelKey: 'simulator.tabs.tracking', icon: Network },
  { id: 'bubble', labelKey: 'simulator.tabs.bubble', icon: Layers },
] as const;

/**
 * Страница /simulator с тремя интерактивными вкладками:
 * «Путь данных», «Симулятор слежки» и «Пузырь фильтров».
 */
export function SimulatorPage() {
  const { t } = useTranslation();
  const activeTab = useSimulatorStore((s) => s.activeTab);
  const setActiveTab = useSimulatorStore((s) => s.setActiveTab);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="max-w-3xl">
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--accent-green)]">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('simulator.localNotice')}</span>
        </p>

        <h1
          className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          {t('simulator.title')}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t('simulator.subtitle')}
        </p>
      </div>

      {/* Переключатель трёх вкладок симулятора */}
      <div
        className="mt-8 inline-flex max-w-full flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-1.5"
        role="tablist"
        aria-label={t('simulator.tabsLabel')}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              data-testid={`simulator-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t(tab.labelKey)}</span>
            </button>
          );
        })}
      </div>

      <div
        className="mt-8"
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
      >
        {activeTab === 'dataPath' && <DataPathTab />}
        {activeTab === 'tracking' && <TrackingSimulatorTab />}
        {activeTab === 'bubble' && <FilterBubbleTab />}
      </div>
    </section>
  );
}
