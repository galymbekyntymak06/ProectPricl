import type { CloudQuizResult, CloudResultItem } from '@/utils/resultsApi';
import {
  classifyOverallLevel,
  type PrivacyBreakdownItem,
  type PrivacyOverallLevel,
} from '@/utils/privacyIndex';

export interface ChartPoint {
  id: number;
  label: string;
  value: number;
  level: PrivacyOverallLevel;
}

export interface ModuleComparisonBar {
  id: 'fingerprint' | 'quest' | 'checklist';
  localScore: number;
  cloudScore: number | null;
}

export interface LevelDistributionSlice {
  level: PrivacyOverallLevel;
  count: number;
  percent: number;
}

function formatShortDate(isoDate: string, lang: 'ru' | 'en'): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ru-RU', {
    day: '2-digit',
    month: '2-digit',
  }).format(parsed);
}

/** График 1: хронологический ряд общего индекса приватности (0–100), до 12 последних снимков */
export function buildIndexTrendSeries(
  items: readonly CloudResultItem[],
  lang: 'ru' | 'en' = 'ru',
): ChartPoint[] {
  const sorted = [...items]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-12);

  return sorted.map((item) => {
    const score = Math.max(0, Math.min(100, Math.round(item.privacy_index)));
    return {
      id: item.id,
      label: formatShortDate(item.created_at, lang),
      value: score,
      level: classifyOverallLevel(score),
    };
  });
}

/** График 2: хронологический ряд баллов квеста безопасности (0–100), до 10 последних попыток */
export function buildQuestScoreSeries(
  quizResults: readonly CloudQuizResult[],
  lang: 'ru' | 'en' = 'ru',
): ChartPoint[] {
  const sorted = [...quizResults]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-10);

  return sorted.map((row) => {
    const score = Math.max(0, Math.min(100, Math.round(row.score)));
    return {
      id: row.id,
      label: formatShortDate(row.created_at, lang),
      value: score,
      level: classifyOverallLevel(score),
    };
  });
}

/** График 3: сравнение текущего локального профиля (3 модуля) с последним облачным снимком */
export function buildModuleComparisonBars(
  localBreakdown: {
    fingerprint: Pick<PrivacyBreakdownItem, 'score'>;
    quest: Pick<PrivacyBreakdownItem, 'score'>;
    checklist: Pick<PrivacyBreakdownItem, 'score'>;
  },
  latestCloud: CloudResultItem | null | undefined,
): ModuleComparisonBar[] {
  const details = latestCloud?.details;
  const readMetric = (raw: unknown): number | null =>
    typeof raw === 'number' && Number.isFinite(raw)
      ? Math.max(0, Math.min(100, Math.round(raw)))
      : null;

  return [
    {
      id: 'fingerprint',
      localScore: Math.round(localBreakdown.fingerprint.score),
      cloudScore: readMetric(details?.fingerprintScore),
    },
    {
      id: 'quest',
      localScore: Math.round(localBreakdown.quest.score),
      cloudScore:
        readMetric(details?.questScore) ??
        (latestCloud?.quiz_result ? Math.round(latestCloud.quiz_result.score) : null),
    },
    {
      id: 'checklist',
      localScore: Math.round(localBreakdown.checklist.score),
      cloudScore: readMetric(details?.checklistScore),
    },
  ];
}

/** График 4: распределение сохранённых отчётов по уровням защиты */
export function buildLevelDistribution(
  items: readonly CloudResultItem[],
): LevelDistributionSlice[] {
  const counts: Record<PrivacyOverallLevel, number> = {
    protected: 0,
    moderate: 0,
    vulnerable: 0,
  };

  for (const item of items) {
    const level = classifyOverallLevel(item.privacy_index);
    counts[level] += 1;
  }

  const total = items.length;
  const order: PrivacyOverallLevel[] = ['protected', 'moderate', 'vulnerable'];

  return order.map((level) => ({
    level,
    count: counts[level],
    percent: total > 0 ? Math.round((counts[level] / total) * 100) : 0,
  }));
}
