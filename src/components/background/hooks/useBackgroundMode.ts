import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BACKGROUND_MODE_CONFIGS,
  resolveBackgroundMode,
  resolveBackgroundTone,
  type BackgroundMode,
  type BackgroundModeConfig,
  type BackgroundTheme,
  type BackgroundTone,
} from '@/components/background/config';
import { CHECKLIST_ITEMS } from '@/data/questData';
import { useAppStore } from '@/store/useAppStore';
import { useQuestStore } from '@/store/useQuestStore';
import { useScannerStore } from '@/store/useScannerStore';
import { useToolsStore } from '@/store/useToolsStore';
import { computePrivacyIndex } from '@/utils/privacyIndex';

export interface BackgroundModeState {
  mode: BackgroundMode;
  modeConfig: BackgroundModeConfig;
  tone: BackgroundTone;
  theme: BackgroundTheme;
  pathname: string;
  privacyScore: number;
  hasPrivacySignal: boolean;
}

/**
 * Вычисляет активный режим фона по маршруту, текущей теме и контекстному индексу приватности.
 */
export function useBackgroundMode(): BackgroundModeState {
  const { pathname } = useLocation();
  const theme = useAppStore((s) => s.theme);

  const fingerprint = useScannerStore((s) => s.fingerprint);
  const browserInfo = useScannerStore((s) => s.browserInfo);
  const questScore = useQuestStore((s) => s.score);
  const questMaxScore = useQuestStore((s) => s.maxScore);
  const questCompleted = useQuestStore((s) => s.isCompleted);
  const checkedChecklistIds = useQuestStore((s) => s.checkedChecklistIds);
  const completedToolIds = useToolsStore((s) => s.completedToolIds);

  return useMemo(() => {
    const mode = resolveBackgroundMode(pathname);
    const modeConfig = BACKGROUND_MODE_CONFIGS[mode];

    const hasPrivacySignal =
      fingerprint !== null ||
      questCompleted ||
      checkedChecklistIds.length > 0 ||
      completedToolIds.length > 0;

    const privacyIndex = computePrivacyIndex({
      fingerprint,
      browserInfo,
      questScore,
      questMaxScore,
      questCompleted,
      checkedChecklistIds,
      totalChecklistCount: CHECKLIST_ITEMS.length,
      completedToolIds,
    });

    const tone = resolveBackgroundTone(privacyIndex.overallScore, hasPrivacySignal);

    return {
      mode,
      modeConfig,
      tone,
      theme,
      pathname,
      privacyScore: privacyIndex.overallScore,
      hasPrivacySignal,
    };
  }, [
    pathname,
    theme,
    fingerprint,
    browserInfo,
    questScore,
    questMaxScore,
    questCompleted,
    checkedChecklistIds,
    completedToolIds,
  ]);
}
