import { useState } from 'react';
import { HudPanel } from '@/components/ui';
import { GuideViewer } from '@/features/tools/components/GuideViewer';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import { PRIVACY_GUIDES } from '@/data/privacyGuides';

export function PrivacyGuidesTool() {
  const { tx } = useLocalText();
  const [guideId, setGuideId] = useState(PRIVACY_GUIDES[0].id);
  const guide = PRIVACY_GUIDES.find((item) => item.id === guideId) ?? PRIVACY_GUIDES[0];

  return (
    <HudPanel padding="lg">
      <div className="space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
            {tx('Выберите, что настраиваем', 'Choose what to set up')}
          </p>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={tx('Инструкции', 'Guides')}
          >
            {PRIVACY_GUIDES.map((item) => {
              const active = item.id === guide.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGuideId(item.id)}
                  className={`min-h-10 cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)]'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
          </div>
        </div>
        <GuideViewer key={guide.id} guide={guide} />
      </div>
    </HudPanel>
  );
}
