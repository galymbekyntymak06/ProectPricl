import { describe, expect, it } from 'vitest';
import { CHECKLIST_ITEMS, QUEST_QUESTIONS, type QuestOptionId } from '@/data/questData';
import {
  computeChecklistProgress,
  evaluateQuestAnswers,
  resolveQuestLevel,
} from '@/features/quest/questEngine';

describe('questEngine.ts', () => {
  it('корректно распределяет уровни новичка, осторожного и защищённого пользователя', () => {
    expect(resolveQuestLevel(0, 100)).toBe('beginner');
    expect(resolveQuestLevel(44, 100)).toBe('beginner');
    expect(resolveQuestLevel(45, 100)).toBe('cautious');
    expect(resolveQuestLevel(79, 100)).toBe('cautious');
    expect(resolveQuestLevel(80, 100)).toBe('protected');
    expect(resolveQuestLevel(100, 100)).toBe('protected');
  });

  it('подсчитывает максимальный и минимальный счёт по всем ситуациям квеста', () => {
    const bestAnswers: Record<string, QuestOptionId> = {};
    const worstAnswers: Record<string, QuestOptionId> = {};

    for (const q of QUEST_QUESTIONS) {
      const best = [...q.options].sort((a, b) => b.points - a.points)[0];
      const worst = [...q.options].sort((a, b) => a.points - b.points)[0];
      bestAnswers[q.id] = best.id;
      worstAnswers[q.id] = worst.id;
    }

    const bestEval = evaluateQuestAnswers(bestAnswers);
    expect(QUEST_QUESTIONS).toHaveLength(15);
    expect(bestEval.score).toBe(QUEST_QUESTIONS.length * 10);
    expect(bestEval.maxScore).toBe(QUEST_QUESTIONS.length * 10);
    expect(bestEval.answeredCount).toBe(QUEST_QUESTIONS.length);
    expect(bestEval.level).toBe('protected');

    const worstEval = evaluateQuestAnswers(worstAnswers);
    expect(worstEval.score).toBe(0);
    expect(worstEval.answeredCount).toBe(QUEST_QUESTIONS.length);
    expect(worstEval.level).toBe('beginner');
  });

  it('вычисляет прогресс чек-листа защиты без дубликатов', () => {
    const total = CHECKLIST_ITEMS.length;
    expect(total).toBe(14);
    expect(computeChecklistProgress([])).toEqual({
      completedCount: 0,
      totalCount: total,
      percent: 0,
    });

    const halfIds = CHECKLIST_ITEMS.slice(0, 7).map((item) => item.id);
    expect(computeChecklistProgress([...halfIds, halfIds[0], 'unknown-id'])).toEqual({
      completedCount: 7,
      totalCount: total,
      percent: 50,
    });

    const allIds = CHECKLIST_ITEMS.map((item) => item.id);
    expect(computeChecklistProgress(allIds)).toEqual({
      completedCount: total,
      totalCount: total,
      percent: 100,
    });
  });
});
