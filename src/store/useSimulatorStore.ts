import { create } from 'zustand';
import type { NewsTopic, SimulatedSiteId } from '@/data/simulatorData';
import {
  createEmptyTopicInteractions,
  type TopicInteractionsMap,
} from '@/features/tracking/filterBubbleEngine';

export type SimulatorTabId = 'dataPath' | 'tracking' | 'bubble';

interface SimulatorState {
  activeTab: SimulatorTabId;
  isGlobePaused: boolean;
  visitedSites: SimulatedSiteId[];
  topicInteractions: TopicInteractionsMap;
  clickedNewsIds: string[];
  likedNewsIds: string[];
  setActiveTab: (tab: SimulatorTabId) => void;
  toggleGlobePaused: () => void;
  setGlobePaused: (paused: boolean) => void;
  visitSite: (siteId: SimulatedSiteId) => void;
  resetTracking: () => void;
  clickNewsItem: (newsId: string, topic: NewsTopic) => void;
  likeNewsItem: (newsId: string, topic: NewsTopic) => void;
  resetBubble: () => void;
}

/**
 * Zustand-хранилище состояния симулятора слежки, 3D-глобуса и пузыря фильтров.
 */
export const useSimulatorStore = create<SimulatorState>((set) => ({
  activeTab: 'dataPath',
  isGlobePaused: false,
  visitedSites: [],
  topicInteractions: createEmptyTopicInteractions(),
  clickedNewsIds: [],
  likedNewsIds: [],
  setActiveTab: (activeTab) => set({ activeTab }),
  toggleGlobePaused: () => set((state) => ({ isGlobePaused: !state.isGlobePaused })),
  setGlobePaused: (isGlobePaused) => set({ isGlobePaused }),
  visitSite: (siteId) =>
    set((state) => {
      if (state.visitedSites.includes(siteId)) {
        return state;
      }
      return {
        visitedSites: [...state.visitedSites, siteId],
      };
    }),
  resetTracking: () => set({ visitedSites: [] }),
  clickNewsItem: (newsId, topic) =>
    set((state) => ({
      clickedNewsIds: state.clickedNewsIds.includes(newsId)
        ? state.clickedNewsIds
        : [...state.clickedNewsIds, newsId],
      topicInteractions: {
        ...state.topicInteractions,
        [topic]: {
          ...state.topicInteractions[topic],
          clicks: state.topicInteractions[topic].clicks + 1,
        },
      },
    })),
  likeNewsItem: (newsId, topic) =>
    set((state) => ({
      likedNewsIds: state.likedNewsIds.includes(newsId)
        ? state.likedNewsIds
        : [...state.likedNewsIds, newsId],
      topicInteractions: {
        ...state.topicInteractions,
        [topic]: {
          ...state.topicInteractions[topic],
          likes: state.topicInteractions[topic].likes + 1,
        },
      },
    })),
  resetBubble: () =>
    set({
      topicInteractions: createEmptyTopicInteractions(),
      clickedNewsIds: [],
      likedNewsIds: [],
    }),
}));
