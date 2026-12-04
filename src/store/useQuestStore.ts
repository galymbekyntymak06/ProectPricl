import { create } from 'zustand';
import { CHECKLIST_ITEMS, QUEST_QUESTIONS, type QuestOptionId } from '@/data/questData';
import { evaluateQuestAnswers, type QuestLevel } from '@/features/quest/questEngine';

export const CHECKLIST_STORAGE_KEY = 'privacy_twin_checklist';

/** Безопасное чтение отмеченных пунктов чек-листа из localStorage */
export function readStoredChecklist(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const validIds = new Set(CHECKLIST_ITEMS.map((item) => item.id));
    return Array.from(
      new Set(
        parsed.filter(
          (item): item is string => typeof item === 'string' && validIds.has(item),
        ),
      ),
    );
  } catch {
    return [];
  }
}

function persistChecklist(ids: string[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Игнорируем ошибку доступа к localStorage в приватном режиме
  }
}

interface QuestState {
  currentStep: number;
  answers: Record<string, QuestOptionId>;
  isCompleted: boolean;
  score: number;
  maxScore: number;
  level: QuestLevel;
  completedAt: number | null;
  checkedChecklistIds: string[];
  selectAnswer: (questionId: string, optionId: QuestOptionId) => void;
  goToNextStep: () => void;
  goToPrevStep: () => void;
  resetQuest: () => void;
  toggleChecklistItem: (itemId: string) => void;
  markChecklistItemCompleted: (itemId: string) => void;
  resetChecklist: () => void;
}

/**
 * Zustand-хранилище результатов квеста и состояния чек-листа приватности (в localStorage).
 */
export const useQuestStore = create<QuestState>((set, get) => ({
  currentStep: 0,
  answers: {},
  isCompleted: false,
  score: 0,
  maxScore: QUEST_QUESTIONS.length * 10,
  level: 'beginner',
  completedAt: null,
  checkedChecklistIds: readStoredChecklist(),
  selectAnswer: (questionId, optionId) =>
    set((state) => {
      const nextAnswers: Record<string, QuestOptionId> = {
        ...state.answers,
        [questionId]: optionId,
      };
      const evaluation = evaluateQuestAnswers(nextAnswers);
      return {
        answers: nextAnswers,
        score: evaluation.score,
        maxScore: evaluation.maxScore,
        level: evaluation.level,
      };
    }),
  goToNextStep: () => {
    const state = get();
    if (state.currentStep + 1 >= QUEST_QUESTIONS.length) {
      const evaluation = evaluateQuestAnswers(state.answers);
      set({
        isCompleted: true,
        score: evaluation.score,
        maxScore: evaluation.maxScore,
        level: evaluation.level,
        completedAt: Date.now(),
      });
      return;
    }
    set({ currentStep: state.currentStep + 1 });
  },
  goToPrevStep: () =>
    set((state) => ({
      currentStep: Math.max(0, state.currentStep - 1),
    })),
  resetQuest: () =>
    set({
      currentStep: 0,
      answers: {},
      isCompleted: false,
      score: 0,
      maxScore: QUEST_QUESTIONS.length * 10,
      level: 'beginner',
      completedAt: null,
    }),
  toggleChecklistItem: (itemId) =>
    set((state) => {
      const exists = state.checkedChecklistIds.includes(itemId);
      const nextIds = exists
        ? state.checkedChecklistIds.filter((id) => id !== itemId)
        : [...state.checkedChecklistIds, itemId];
      persistChecklist(nextIds);
      return { checkedChecklistIds: nextIds };
    }),
  markChecklistItemCompleted: (itemId) =>
    set((state) => {
      const validIds = new Set(CHECKLIST_ITEMS.map((item) => item.id));
      if (!validIds.has(itemId) || state.checkedChecklistIds.includes(itemId)) {
        return state;
      }
      const nextIds = [...state.checkedChecklistIds, itemId];
      persistChecklist(nextIds);
      return { checkedChecklistIds: nextIds };
    }),
  resetChecklist: () => {
    persistChecklist([]);
    set({ checkedChecklistIds: [] });
  },
}));
