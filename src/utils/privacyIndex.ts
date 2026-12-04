import { CHECKLIST_ITEMS } from '@/data/questData';
import {
  TOOLS_CATALOG,
  TOOLS_PRIVACY_CONFIG,
  computeToolsPrivacyBonus,
  isValidToolId,
} from '@/features/tools/config';
import type { BrowserInfoSnapshot } from '@/utils/browserInfo';
import type { FingerprintReport } from '@/utils/fingerprint';

/**
 * Веса трёх основных компонентов итогового индекса приватности (в сумме дают 1.0).
 */
export const PRIVACY_INDEX_WEIGHTS = {
  fingerprint: 0.3,
  quest: 0.35,
  checklist: 0.35,
} as const;

export { TOOLS_PRIVACY_CONFIG };

/**
 * Пороговые значения для классификации итогового индекса приватности.
 */
export const PRIVACY_LEVEL_THRESHOLDS = {
  moderateMin: 40,
  protectedMin: 75,
} as const;

export type PrivacyOverallLevel = 'vulnerable' | 'moderate' | 'protected';
export type RecommendationPriority = 'high' | 'medium' | 'low';
export type RecommendationCategory = 'scanner' | 'quest' | 'checklist' | 'tools';

export interface PrivacyRecommendation {
  id: string;
  priority: RecommendationPriority;
  category: RecommendationCategory;
  actionRoute: string;
  titleKey: string;
  bodyKey: string;
}

export interface PrivacyComponentBreakdown {
  key: 'fingerprint' | 'quest' | 'checklist';
  score: number;
  weight: number;
  weightedContribution: number;
  completed: boolean;
}

export type PrivacyBreakdownItem = PrivacyComponentBreakdown;

export interface PrivacyToolsSummary {
  completedToolIds: string[];
  completedCount: number;
  totalCount: number;
  bonusPoints: number;
  maxBonusPoints: number;
}

/**
 * Классифицирует числовой индекс приватности (0–100) по уровням защиты.
 */
export function classifyOverallLevel(overallScore: number): PrivacyOverallLevel {
  if (overallScore >= PRIVACY_LEVEL_THRESHOLDS.protectedMin) {
    return 'protected';
  }
  if (overallScore >= PRIVACY_LEVEL_THRESHOLDS.moderateMin) {
    return 'moderate';
  }
  return 'vulnerable';
}

export interface PrivacyIndexInput {
  fingerprint: FingerprintReport | null;
  browserInfo?: BrowserInfoSnapshot | null;
  questScore: number;
  questMaxScore: number;
  questCompleted: boolean;
  checkedChecklistIds: readonly string[];
  totalChecklistCount?: number;
  completedToolIds?: readonly string[];
}

export interface PrivacyIndexResult {
  overallScore: number;
  level: PrivacyOverallLevel;
  completedModulesCount: number;
  breakdown: {
    fingerprint: PrivacyComponentBreakdown;
    quest: PrivacyComponentBreakdown;
    checklist: PrivacyComponentBreakdown;
  };
  tools: PrivacyToolsSummary;
  recommendations: PrivacyRecommendation[];
}

const PRIORITY_CHECKLIST_ITEMS: readonly {
  id: string;
  priority: RecommendationPriority;
}[] = [
  { id: 'twoFactorAuth', priority: 'high' },
  { id: 'passwordManager', priority: 'high' },
  { id: 'trackerBlocker', priority: 'medium' },
  { id: 'thirdPartyCookies', priority: 'medium' },
  { id: 'privateDns', priority: 'medium' },
];

/**
 * Вычисляет оценку устойчивости браузера к снятию отпечатка (0–100).
 * Чем ниже уникальность устройства, тем сложнее выделить пользователя среди других.
 */
export function computeFingerprintPrivacyScore(
  fingerprint: FingerprintReport | null,
  browserInfo?: BrowserInfoSnapshot | null,
): number {
  if (!fingerprint) {
    return 0;
  }

  let score = 100 - fingerprint.uniquenessPercent;

  if (browserInfo?.cookiesEnabled === false) {
    score += 5;
  }
  if (browserInfo?.doNotTrack === 'enabled') {
    score += 5;
  }
  if (!fingerprint.canvasSupported) {
    score += 5;
  }

  return Math.max(5, Math.min(100, Math.round(score)));
}

/**
 * Рассчитывает итоговый индекс приватности (0–100), разбивку по трём базовым модулям,
 * вклад практических инструментов (/tools) и персональные рекомендации.
 */
export function computePrivacyIndex(input: PrivacyIndexInput): PrivacyIndexResult {
  const totalChecklist = Math.max(1, input.totalChecklistCount ?? CHECKLIST_ITEMS.length);
  const validChecklistIds = new Set(CHECKLIST_ITEMS.map((item) => item.id));
  const uniqueCheckedIds = Array.from(
    new Set(input.checkedChecklistIds.filter((id) => validChecklistIds.has(id))),
  );

  const fingerprintCompleted = input.fingerprint !== null;
  const fingerprintScore = computeFingerprintPrivacyScore(
    input.fingerprint,
    input.browserInfo,
  );

  const questCompleted = input.questCompleted;
  const questScoreNormalized =
    questCompleted && input.questMaxScore > 0
      ? Math.max(
          0,
          Math.min(100, Math.round((input.questScore / input.questMaxScore) * 100)),
        )
      : 0;

  const checklistDoneCount = Math.min(totalChecklist, uniqueCheckedIds.length);
  const checklistCompleted = checklistDoneCount > 0;
  const checklistScoreNormalized = Math.round(
    (checklistDoneCount / totalChecklist) * 100,
  );

  const validToolIds = Array.from(
    new Set((input.completedToolIds ?? []).filter((id) => isValidToolId(id))),
  );
  const toolsBonusPoints = computeToolsPrivacyBonus(validToolIds);

  const fingerprintWeighted = fingerprintScore * PRIVACY_INDEX_WEIGHTS.fingerprint;
  const questWeighted = questScoreNormalized * PRIVACY_INDEX_WEIGHTS.quest;
  const checklistWeighted = checklistScoreNormalized * PRIVACY_INDEX_WEIGHTS.checklist;

  const overallScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        fingerprintWeighted + questWeighted + checklistWeighted + toolsBonusPoints,
      ),
    ),
  );

  const level: PrivacyOverallLevel =
    overallScore >= PRIVACY_LEVEL_THRESHOLDS.protectedMin
      ? 'protected'
      : overallScore >= PRIVACY_LEVEL_THRESHOLDS.moderateMin
        ? 'moderate'
        : 'vulnerable';

  const completedModulesCount = [
    fingerprintCompleted,
    questCompleted,
    checklistCompleted,
  ].filter(Boolean).length;

  const recommendations: PrivacyRecommendation[] = [];

  if (!fingerprintCompleted) {
    recommendations.push({
      id: 'runScanner',
      priority: 'high',
      category: 'scanner',
      actionRoute: '/scanner',
      titleKey: 'report.recommendations.items.runScanner.title',
      bodyKey: 'report.recommendations.items.runScanner.body',
    });
  } else if (input.fingerprint && input.fingerprint.uniquenessPercent >= 70) {
    recommendations.push({
      id: 'reduceFingerprint',
      priority: 'high',
      category: 'scanner',
      actionRoute: '/quest#privacy-checklist-section',
      titleKey: 'report.recommendations.items.reduceFingerprint.title',
      bodyKey: 'report.recommendations.items.reduceFingerprint.body',
    });
  }

  if (!questCompleted) {
    recommendations.push({
      id: 'completeQuest',
      priority: 'high',
      category: 'quest',
      actionRoute: '/quest',
      titleKey: 'report.recommendations.items.completeQuest.title',
      bodyKey: 'report.recommendations.items.completeQuest.body',
    });
  } else if (questScoreNormalized < 70) {
    recommendations.push({
      id: 'reviewQuestMistakes',
      priority: 'medium',
      category: 'quest',
      actionRoute: '/quest',
      titleKey: 'report.recommendations.items.reviewQuestMistakes.title',
      bodyKey: 'report.recommendations.items.reviewQuestMistakes.body',
    });
  }

  const checkedSet = new Set(uniqueCheckedIds);
  let addedChecklistTips = 0;
  for (const item of PRIORITY_CHECKLIST_ITEMS) {
    if (!checkedSet.has(item.id) && addedChecklistTips < 3) {
      recommendations.push({
        id: `checklist_${item.id}`,
        priority: item.priority,
        category: 'checklist',
        actionRoute: '/quest#privacy-checklist-section',
        titleKey: `report.recommendations.items.${item.id}.title`,
        bodyKey: `report.recommendations.items.${item.id}.body`,
      });
      addedChecklistTips += 1;
    }
  }

  if (validToolIds.length === 0 && overallScore < PRIVACY_LEVEL_THRESHOLDS.protectedMin) {
    recommendations.push({
      id: 'usePrivacyTools',
      priority: 'medium',
      category: 'tools',
      actionRoute: '/tools',
      titleKey: 'report.recommendations.items.usePrivacyTools.title',
      bodyKey: 'report.recommendations.items.usePrivacyTools.body',
    });
  }

  if (
    recommendations.length === 0 ||
    (overallScore >= 75 && recommendations.length < 2)
  ) {
    recommendations.push({
      id: 'maintainHabits',
      priority: 'low',
      category: 'checklist',
      actionRoute: '/rights',
      titleKey: 'report.recommendations.items.maintainHabits.title',
      bodyKey: 'report.recommendations.items.maintainHabits.body',
    });
  }

  return {
    overallScore,
    level,
    completedModulesCount,
    breakdown: {
      fingerprint: {
        key: 'fingerprint',
        score: fingerprintScore,
        weight: PRIVACY_INDEX_WEIGHTS.fingerprint,
        weightedContribution: Math.round(fingerprintWeighted),
        completed: fingerprintCompleted,
      },
      quest: {
        key: 'quest',
        score: questScoreNormalized,
        weight: PRIVACY_INDEX_WEIGHTS.quest,
        weightedContribution: Math.round(questWeighted),
        completed: questCompleted,
      },
      checklist: {
        key: 'checklist',
        score: checklistScoreNormalized,
        weight: PRIVACY_INDEX_WEIGHTS.checklist,
        weightedContribution: Math.round(checklistWeighted),
        completed: checklistCompleted,
      },
    },
    tools: {
      completedToolIds: validToolIds,
      completedCount: validToolIds.length,
      totalCount: TOOLS_CATALOG.length,
      bonusPoints: toolsBonusPoints,
      maxBonusPoints: TOOLS_PRIVACY_CONFIG.maxBonusPoints,
    },
    recommendations,
  };
}
