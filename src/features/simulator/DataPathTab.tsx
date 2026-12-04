import { useTranslation } from 'react-i18next';
import { GLOBE_NODES } from '@/data/simulatorData';
import { DataPathGlobeWrapper } from '@/scenes/DataPathGlobeWrapper';
import { useSimulatorStore } from '@/store/useSimulatorStore';

const ALL_DESTINATION_IDS = GLOBE_NODES.slice(1).map((node) => node.id);

/**
 * Вкладка 1: «Путь данных» — 3D-глобус передачи сигналов к серверам и рекламным сетям.
 */
export function DataPathTab() {
  const { t } = useTranslation();
  const isGlobePaused = useSimulatorStore((s) => s.isGlobePaused);
  const toggleGlobePaused = useSimulatorStore((s) => s.toggleGlobePaused);

  return (
    <div
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
      data-testid="tab-panel-data-path"
    >
      <div className="lg:col-span-7">
        <DataPathGlobeWrapper
          activeNodeIds={ALL_DESTINATION_IDS}
          isPaused={isGlobePaused}
          onTogglePause={toggleGlobePaused}
        />
      </div>

      <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
        <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
          {t('simulator.dataPath.nodesHeading')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {t('simulator.dataPath.nodesDescription')}
        </p>

        <ul className="mt-5 divide-y divide-[var(--border-subtle)]">
          {GLOBE_NODES.map((node) => (
            <li key={node.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: node.colorHex }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {t(node.labelKey)}
                  </span>
                </div>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {t(node.regionKey)}
                </span>
              </div>
              <p className="mt-1 pl-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {t(node.roleKey)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
