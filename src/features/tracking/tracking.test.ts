import { describe, expect, it } from 'vitest';
import { FILTER_BUBBLE_NEWS } from '@/data/simulatorData';
import { buildAdProfile } from '@/features/tracking/profileEngine';
import {
  calculateFeedDiversity,
  computeBubbleFeed,
  createEmptyTopicInteractions,
} from '@/features/tracking/filterBubbleEngine';

describe('profileEngine.ts', () => {
  it('возвращает пустой портрет при отсутствии визитов на сайты', () => {
    const profile = buildAdProfile([]);

    expect(profile.visitedCount).toBe(0);
    expect(profile.activeTrackerIds).toHaveLength(0);
    expect(profile.interests).toHaveLength(0);
    expect(profile.estimatedAgeBracket).toBe('unknown');
    expect(profile.estimatedIncomeTier).toBe('unknown');
    expect(profile.likelyPurchases).toHaveLength(0);
    expect(profile.confidencePercent).toBe(0);
  });

  it('накапливает интересы, трекеры и уверенность с каждым новым визитом', () => {
    const afterOne = buildAdProfile(['shop']);
    const afterThree = buildAdProfile(['shop', 'travel', 'gaming']);

    expect(afterOne.visitedCount).toBe(1);
    expect(afterOne.activeTrackerIds).toContain('retarget-cdn');
    expect(afterOne.likelyPurchases).toContain('wirelessHeadphones');

    expect(afterThree.visitedCount).toBe(3);
    expect(afterThree.confidencePercent).toBeGreaterThan(afterOne.confidencePercent);
    expect(afterThree.activeTrackerIds.length).toBeGreaterThan(
      afterOne.activeTrackerIds.length,
    );
    expect(afterThree.interests.length).toBeGreaterThan(afterOne.interests.length);
    expect(afterThree.estimatedAgeBracket).not.toBe('unknown');
    expect(afterThree.estimatedIncomeTier).not.toBe('unknown');
  });
});

describe('filterBubbleEngine.ts', () => {
  it('показывает 100% разнообразия и все 20 новостей до взаимодействия', () => {
    const interactions = createEmptyTopicInteractions();
    const state = computeBubbleFeed(FILTER_BUBBLE_NEWS, interactions);

    expect(state.visibleItems).toHaveLength(20);
    expect(state.diversityPercent).toBe(100);
    expect(state.dominantTopic).toBeNull();
  });

  it('постепенно снижает разнообразие ленты и сужает её до одной темы при кликах и лайках', () => {
    const interactions = createEmptyTopicInteractions();

    // Начальные взаимодействия с темой tech
    interactions.tech.clicks = 2;
    const step1 = computeBubbleFeed(FILTER_BUBBLE_NEWS, interactions);
    expect(step1.diversityPercent).toBeLessThan(100);
    expect(step1.dominantTopic).toBe('tech');

    // Усиление интереса через лайки сужает ленту сильнее
    interactions.tech.likes = 3;
    const step2 = computeBubbleFeed(FILTER_BUBBLE_NEWS, interactions);
    expect(step2.diversityPercent).toBeLessThanOrEqual(step1.diversityPercent);
    expect(step2.visibleItems.every((item) => item.topic === 'tech')).toBe(true);
    expect(step2.diversityPercent).toBe(0);
  });

  it('calculateFeedDiversity возвращает 0 для однородной темы и > 0 для смешанной выборки', () => {
    const onlyTech = FILTER_BUBBLE_NEWS.filter((item) => item.topic === 'tech');
    const mixed = FILTER_BUBBLE_NEWS.slice(0, 5);

    expect(calculateFeedDiversity(onlyTech)).toBe(0);
    expect(calculateFeedDiversity(mixed)).toBe(100);
  });
});
