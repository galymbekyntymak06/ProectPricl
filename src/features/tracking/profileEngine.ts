import {
  SIMULATED_SITES,
  type SimulatedSiteId,
  type TrackerNodeId,
} from '@/data/simulatorData';

export type EstimatedAgeBracket = 'unknown' | '18-24' | '25-34' | '35-44';
export type EstimatedIncomeTier = 'unknown' | 'medium' | 'upperMedium' | 'high';

export interface InferredInterest {
  id: string;
  weight: number;
}

export interface AdProfile {
  visitedCount: number;
  activeTrackerIds: TrackerNodeId[];
  activeTrackerNames: string[];
  interests: InferredInterest[];
  estimatedAgeBracket: EstimatedAgeBracket;
  estimatedIncomeTier: EstimatedIncomeTier;
  likelyPurchases: string[];
  confidencePercent: number;
}

/**
 * Вычисляет рекламный портрет пользователя на основе списка посещённых вымышленных сайтов.
 * Чистая детерминированная функция — используется в UI и unit-тестах.
 */
export function buildAdProfile(visitedSiteIds: readonly SimulatedSiteId[]): AdProfile {
  const uniqueSiteIds = Array.from(new Set(visitedSiteIds));
  if (uniqueSiteIds.length === 0) {
    return {
      visitedCount: 0,
      activeTrackerIds: [],
      activeTrackerNames: [],
      interests: [],
      estimatedAgeBracket: 'unknown',
      estimatedIncomeTier: 'unknown',
      likelyPurchases: [],
      confidencePercent: 0,
    };
  }

  const visitedConfigs = uniqueSiteIds
    .map((id) => SIMULATED_SITES.find((site) => site.id === id))
    .filter((site): site is (typeof SIMULATED_SITES)[number] => Boolean(site));

  const trackerIdsSet = new Set<TrackerNodeId>();
  const trackerNamesSet = new Set<string>();
  const interestScoreMap = new Map<string, number>();
  const purchaseSet = new Set<string>();
  const ageVotes = new Map<'18-24' | '25-34' | '35-44', number>();
  let totalIncomeScore = 0;

  for (const site of visitedConfigs) {
    for (const trackerId of site.trackerIds) {
      trackerIdsSet.add(trackerId);
    }
    for (const trackerName of site.trackerNames) {
      trackerNamesSet.add(trackerName);
    }
    site.interestIds.forEach((interestId, idx) => {
      const current = interestScoreMap.get(interestId) ?? 0;
      const boost = idx === 0 ? 45 : 32;
      interestScoreMap.set(interestId, Math.min(98, current + boost));
    });
    for (const purchaseId of site.purchaseIds) {
      purchaseSet.add(purchaseId);
    }
    ageVotes.set(site.ageHint, (ageVotes.get(site.ageHint) ?? 0) + 1);
    totalIncomeScore += site.incomeScore;
  }

  // Добавляем вес кросс-сайтовых совпадений интересов, когда активны общие трекеры
  const crossSiteOverlap = Math.max(0, visitedConfigs.length - 1);
  const interests: InferredInterest[] = Array.from(interestScoreMap.entries())
    .map(([id, weight]) => ({
      id,
      weight: Math.min(98, weight + crossSiteOverlap * 8),
    }))
    .sort((a, b) => b.weight - a.weight);

  let estimatedAgeBracket: EstimatedAgeBracket = '25-34';
  let topAgeVotes = -1;
  for (const [bracket, count] of ageVotes.entries()) {
    if (count > topAgeVotes) {
      topAgeVotes = count;
      estimatedAgeBracket = bracket;
    }
  }

  const avgIncome = totalIncomeScore / visitedConfigs.length;
  const estimatedIncomeTier: EstimatedIncomeTier =
    avgIncome >= 2.6 ? 'high' : avgIncome >= 1.8 ? 'upperMedium' : 'medium';

  const confidencePercent = Math.min(
    96,
    24 + visitedConfigs.length * 14 + trackerIdsSet.size * 3,
  );

  return {
    visitedCount: visitedConfigs.length,
    activeTrackerIds: Array.from(trackerIdsSet),
    activeTrackerNames: Array.from(trackerNamesSet),
    interests,
    estimatedAgeBracket,
    estimatedIncomeTier,
    likelyPurchases: Array.from(purchaseSet),
    confidencePercent,
  };
}
