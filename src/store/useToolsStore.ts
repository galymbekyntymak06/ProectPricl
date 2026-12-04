import { create } from 'zustand';
import {
  TOOLS_BY_ID,
  createDefaultToolFlags,
  isValidToolId,
  type ToolId,
} from '@/features/tools/config';
import { useQuestStore } from '@/store/useQuestStore';
import { apiGetPublicToolFlags, apiRecordToolUsage } from '@/utils/toolsApi';

export const TOOLS_PROGRESS_STORAGE_KEY = 'privacy_twin_tools_progress';

interface StoredToolsProgress {
  completedToolIds: ToolId[];
  usageCounts: Record<string, number>;
}

export function readStoredToolsProgress(): StoredToolsProgress {
  const empty: StoredToolsProgress = { completedToolIds: [], usageCounts: {} };
  if (typeof window === 'undefined') {
    return empty;
  }
  try {
    const raw = window.localStorage.getItem(TOOLS_PROGRESS_STORAGE_KEY);
    if (!raw) {
      return empty;
    }
    const parsed = JSON.parse(raw) as Partial<StoredToolsProgress>;
    const completedToolIds = Array.isArray(parsed.completedToolIds)
      ? Array.from(
          new Set(
            parsed.completedToolIds.filter(
              (item): item is ToolId => typeof item === 'string' && isValidToolId(item),
            ),
          ),
        )
      : [];
    const usageCounts: Record<string, number> = {};
    if (parsed.usageCounts && typeof parsed.usageCounts === 'object') {
      for (const [k, v] of Object.entries(parsed.usageCounts)) {
        if (isValidToolId(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          usageCounts[k] = Math.floor(v);
        }
      }
    }
    return { completedToolIds, usageCounts };
  } catch {
    return empty;
  }
}

function persistToolsProgress(progress: StoredToolsProgress): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(TOOLS_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Игнорируем ошибку доступа к localStorage в приватном режиме
  }
}

interface ToolsState {
  featureFlags: Record<ToolId, boolean>;
  flagsLoaded: boolean;
  flagsLoading: boolean;
  completedToolIds: ToolId[];
  usageCounts: Record<string, number>;
  loadFeatureFlags: (force?: boolean) => Promise<void>;
  setToolFlagLocal: (toolId: ToolId, enabled: boolean) => void;
  isToolEnabled: (toolId: ToolId) => boolean;
  recordToolUsage: (toolId: ToolId, options?: { syncServer?: boolean }) => void;
  resetToolsProgress: () => void;
}

const initialProgress = readStoredToolsProgress();

/**
 * Zustand-хранилище состояния раздела /tools:
 * feature-флаги (из GET /tools/flags с безопасным fallback), прогресс и связь с чек-листом.
 */
export const useToolsStore = create<ToolsState>((set, get) => ({
  featureFlags: createDefaultToolFlags(),
  flagsLoaded: false,
  flagsLoading: false,
  completedToolIds: initialProgress.completedToolIds,
  usageCounts: initialProgress.usageCounts,

  loadFeatureFlags: async (force = false) => {
    const state = get();
    if (state.flagsLoading || (state.flagsLoaded && !force)) {
      return;
    }
    set({ flagsLoading: true });
    try {
      const response = await apiGetPublicToolFlags();
      const nextFlags = createDefaultToolFlags();
      for (const [key, value] of Object.entries(response.flags)) {
        if (isValidToolId(key)) {
          nextFlags[key] = Boolean(value);
        }
      }
      set({ featureFlags: nextFlags, flagsLoaded: true, flagsLoading: false });
    } catch {
      // При автономной работе без облачного сервера сохраняем локальную доступность
      set({ flagsLoaded: true, flagsLoading: false });
    }
  },

  setToolFlagLocal: (toolId, enabled) =>
    set((state) => ({
      featureFlags: {
        ...state.featureFlags,
        [toolId]: enabled,
      },
    })),

  isToolEnabled: (toolId) => get().featureFlags[toolId] !== false,

  recordToolUsage: (toolId, options) => {
    const state = get();
    if (state.featureFlags[toolId] === false) {
      return;
    }
    const nextCompleted = state.completedToolIds.includes(toolId)
      ? state.completedToolIds
      : [...state.completedToolIds, toolId];
    const nextCounts: Record<string, number> = {
      ...state.usageCounts,
      [toolId]: (state.usageCounts[toolId] ?? 0) + 1,
    };

    persistToolsProgress({
      completedToolIds: nextCompleted,
      usageCounts: nextCounts,
    });
    set({
      completedToolIds: nextCompleted,
      usageCounts: nextCounts,
    });

    const tool = TOOLS_BY_ID[toolId];
    if (tool.checklistLinkId) {
      useQuestStore.getState().markChecklistItemCompleted(tool.checklistLinkId);
    }

    if (options?.syncServer !== false && typeof fetch === 'function') {
      void apiRecordToolUsage(toolId).catch(() => {
        // Не блокируем локальную работу инструментов, если сервер выключен
      });
    }
  },

  resetToolsProgress: () => {
    persistToolsProgress({ completedToolIds: [], usageCounts: {} });
    set({ completedToolIds: [], usageCounts: {} });
  },
}));
