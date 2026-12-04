import { NEWS_TOPICS, type NewsItemConfig, type NewsTopic } from '@/data/simulatorData';

export interface TopicInteractionCounts {
  clicks: number;
  likes: number;
}

export type TopicInteractionsMap = Record<NewsTopic, TopicInteractionCounts>;

export interface BubbleFeedState {
  visibleItems: NewsItemConfig[];
  diversityPercent: number;
  dominantTopic: NewsTopic | null;
  totalSignals: number;
  topicShares: Record<NewsTopic, number>;
}

/** Создаёт пустую карту взаимодействий с темами */
export function createEmptyTopicInteractions(): TopicInteractionsMap {
  return {
    tech: { clicks: 0, likes: 0 },
    science: { clicks: 0, likes: 0 },
    ecology: { clicks: 0, likes: 0 },
    culture: { clicks: 0, likes: 0 },
    sports: { clicks: 0, likes: 0 },
  };
}

/**
 * Вычисляет индекс разнообразия ленты в процентах (0..100) через нормализованную
 * энтропию Шеннона по распределению тем в видимых карточках.
 */
export function calculateFeedDiversity(
  visibleItems: readonly NewsItemConfig[],
  totalTopicsCount: number = NEWS_TOPICS.length,
): number {
  if (visibleItems.length === 0 || totalTopicsCount <= 1) {
    return 0;
  }

  const counts = new Map<NewsTopic, number>();
  for (const item of visibleItems) {
    counts.set(item.topic, (counts.get(item.topic) ?? 0) + 1);
  }

  if (counts.size <= 1) {
    return 0;
  }

  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / visibleItems.length;
    if (p > 0) {
      entropy -= p * Math.log2(p);
    }
  }

  const maxEntropy = Math.log2(totalTopicsCount);
  const normalized = Math.round((entropy / maxEntropy) * 100);
  return Math.max(0, Math.min(100, normalized));
}

/**
 * Алгоритм «пузыря фильтров»: каждый клик (+1) и лайк (+2) усиливают вес выбранной темы
 * и постепенно отсеивают остальные темы, сужая ленту вплоть до одной доминирующей темы.
 */
export function computeBubbleFeed(
  allItems: readonly NewsItemConfig[],
  interactions: TopicInteractionsMap,
): BubbleFeedState {
  const affinityByTopic = {} as Record<NewsTopic, number>;
  let totalSignals = 0;

  for (const topic of NEWS_TOPICS) {
    const entry = interactions[topic];
    const score = entry.clicks + entry.likes * 2;
    affinityByTopic[topic] = score;
    totalSignals += score;
  }

  if (totalSignals === 0) {
    const equalShare = Math.round(100 / NEWS_TOPICS.length);
    return {
      visibleItems: [...allItems],
      diversityPercent: calculateFeedDiversity(allItems),
      dominantTopic: null,
      totalSignals: 0,
      topicShares: {
        tech: equalShare,
        science: equalShare,
        ecology: equalShare,
        culture: equalShare,
        sports: equalShare,
      },
    };
  }

  // Сортируем темы по накопленному интересу пользователя
  const rankedTopics = [...NEWS_TOPICS].sort(
    (a, b) => affinityByTopic[b] - affinityByTopic[a],
  );
  const dominantTopic = rankedTopics[0];

  // Чем выше концентрация сигналов и их общее число, тем меньше тем остаётся в ленте
  const dominanceRatio = affinityByTopic[dominantTopic] / totalSignals;
  const bubbleStrength = Math.min(
    1,
    totalSignals * 0.14 * (0.55 + dominanceRatio * 0.65),
  );

  let allowedTopicCount = NEWS_TOPICS.length;
  if (bubbleStrength >= 0.92) {
    allowedTopicCount = 1;
  } else if (bubbleStrength >= 0.68) {
    allowedTopicCount = 2;
  } else if (bubbleStrength >= 0.44) {
    allowedTopicCount = 3;
  } else if (bubbleStrength >= 0.22) {
    allowedTopicCount = 4;
  }

  const allowedTopics = new Set<NewsTopic>(rankedTopics.slice(0, allowedTopicCount));

  // Отбираем новости из разрешённых тем: больше карточек для главной темы, меньше для остальных
  const filtered: NewsItemConfig[] = [];
  for (const topic of rankedTopics) {
    if (!allowedTopics.has(topic)) {
      continue;
    }
    const topicItems = allItems.filter((item) => item.topic === topic);
    if (topic === dominantTopic) {
      filtered.push(...topicItems);
    } else {
      const rankIndex = rankedTopics.indexOf(topic);
      const keepLimit = Math.max(1, 4 - rankIndex - Math.floor(bubbleStrength * 2));
      filtered.push(...topicItems.slice(0, keepLimit));
    }
  }

  // Вычисляем доли тем в текущей выдаче
  const topicShares = {} as Record<NewsTopic, number>;
  for (const topic of NEWS_TOPICS) {
    const count = filtered.filter((item) => item.topic === topic).length;
    topicShares[topic] =
      filtered.length > 0 ? Math.round((count / filtered.length) * 100) : 0;
  }

  return {
    visibleItems: filtered,
    diversityPercent: calculateFeedDiversity(filtered),
    dominantTopic,
    totalSignals,
    topicShares,
  };
}
