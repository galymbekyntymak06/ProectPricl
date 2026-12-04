import { CHECKLIST_ITEMS, QUEST_QUESTIONS, type QuestOptionId } from '@/data/questData';

export type QuestLevel = 'beginner' | 'cautious' | 'protected';

export interface QuestEvaluation {
  score: number;
  maxScore: number;
  answeredCount: number;
  totalQuestions: number;
  percent: number;
  level: QuestLevel;
}

export interface ChecklistProgress {
  completedCount: number;
  totalCount: number;
  percent: number;
}

/**
 * Определяет уровень цифровой грамотности по итоговому числу баллов квеста.
 */
export function resolveQuestLevel(score: number, maxScore: number): QuestLevel {
  if (maxScore <= 0) {
    return 'beginner';
  }
  const ratio = score / maxScore;
  if (ratio >= 0.8) {
    return 'protected';
  }
  if (ratio >= 0.45) {
    return 'cautious';
  }
  return 'beginner';
}

/**
 * Подсчитывает набранные баллы, процент и уровень по выбранным ответам квеста.
 */
export function evaluateQuestAnswers(
  answers: Readonly<Record<string, QuestOptionId>>,
): QuestEvaluation {
  let score = 0;
  let maxScore = 0;
  let answeredCount = 0;

  for (const question of QUEST_QUESTIONS) {
    const questionMax = Math.max(...question.options.map((opt) => opt.points));
    maxScore += questionMax;

    const chosenId = answers[question.id];
    if (chosenId) {
      const option = question.options.find((opt) => opt.id === chosenId);
      if (option) {
        score += option.points;
        answeredCount += 1;
      }
    }
  }

  const percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return {
    score,
    maxScore,
    answeredCount,
    totalQuestions: QUEST_QUESTIONS.length,
    percent,
    level: resolveQuestLevel(score, maxScore),
  };
}

/**
 * Вычисляет прогресс заполнения чек-листа защиты (в процентах 0..100).
 */
export function computeChecklistProgress(
  checkedIds: readonly string[],
  totalCount: number = CHECKLIST_ITEMS.length,
): ChecklistProgress {
  if (totalCount <= 0) {
    return { completedCount: 0, totalCount: 0, percent: 0 };
  }
  const validSet = new Set(CHECKLIST_ITEMS.map((item) => item.id));
  const completedCount = new Set(checkedIds.filter((id) => validSet.has(id))).size;
  const percent = Math.min(100, Math.round((completedCount / totalCount) * 100));
  return {
    completedCount,
    totalCount,
    percent,
  };
}
