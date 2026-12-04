import { describe, expect, it } from 'vitest';
import {
  buildIndexTrendSeries,
  buildLevelDistribution,
  buildModuleComparisonBars,
  buildQuestScoreSeries,
} from '@/utils/dashboardCharts';
import type { CloudQuizResult, CloudResultItem } from '@/utils/resultsApi';

const SAMPLE_ITEMS: CloudResultItem[] = [
  {
    id: 2,
    user_id: 1,
    privacy_index: 82,
    details: { fingerprintScore: 76, questScore: 85, checklistScore: 84 },
    quiz_result: {
      id: 2,
      score: 85,
      level: 'protected',
      created_at: '2026-11-20T12:00:00Z',
    },
    created_at: '2026-11-20T12:00:00Z',
  },
  {
    id: 1,
    user_id: 1,
    privacy_index: 35,
    details: { fingerprintScore: 20, questScore: 40, checklistScore: 45 },
    quiz_result: {
      id: 1,
      score: 40,
      level: 'beginner',
      created_at: '2026-11-10T10:00:00Z',
    },
    created_at: '2026-11-10T10:00:00Z',
  },
];

describe('dashboardCharts (шаг 10.3 — 4 графика динамики)', () => {
  it('сортирует динамику индекса приватности хронологически и классифицирует уровни', () => {
    const series = buildIndexTrendSeries(SAMPLE_ITEMS, 'ru');
    expect(series.map((p) => p.id)).toEqual([1, 2]);
    expect(series[0].value).toBe(35);
    expect(series[0].level).toBe('vulnerable');
    expect(series[1].value).toBe(82);
    expect(series[1].level).toBe('protected');
  });

  it('строит хронологический ряд баллов квеста', () => {
    const quizzes: CloudQuizResult[] = [
      { id: 9, score: 90, level: 'protected', created_at: '2026-11-25T10:00:00Z' },
      { id: 5, score: 55, level: 'cautious', created_at: '2026-11-05T10:00:00Z' },
    ];
    const series = buildQuestScoreSeries(quizzes, 'en');
    expect(series.map((p) => p.value)).toEqual([55, 90]);
    expect(series[0].level).toBe('moderate');
    expect(series[1].level).toBe('protected');
  });

  it('сравнивает локальный профиль по трём модулям с последним облачным снимком', () => {
    const bars = buildModuleComparisonBars(
      {
        fingerprint: { score: 65 },
        quest: { score: 90 },
        checklist: { score: 75 },
      },
      SAMPLE_ITEMS[0],
    );

    expect(bars).toEqual([
      { id: 'fingerprint', localScore: 65, cloudScore: 76 },
      { id: 'quest', localScore: 90, cloudScore: 85 },
      { id: 'checklist', localScore: 75, cloudScore: 84 },
    ]);
  });

  it('считает распределение отчётов по уровням защиты', () => {
    const slices = buildLevelDistribution(SAMPLE_ITEMS);
    expect(slices).toEqual([
      { level: 'protected', count: 1, percent: 50 },
      { level: 'moderate', count: 0, percent: 0 },
      { level: 'vulnerable', count: 1, percent: 50 },
    ]);
  });
});
