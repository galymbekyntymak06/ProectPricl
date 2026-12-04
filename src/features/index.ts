export { FingerprintPanel } from '@/features/scanner/FingerprintPanel';
export { PasswordCheckerBlock } from '@/features/scanner/PasswordCheckerBlock';
export { TiltDataCard } from '@/features/scanner/TiltDataCard';
export { TypingScanLog } from '@/features/scanner/TypingScanLog';
export {
  formatScannerItems,
  type ScannerCardDescriptor,
} from '@/features/scanner/formatScannerItems';
export { DataPathTab } from '@/features/simulator/DataPathTab';
export { FilterBubbleTab } from '@/features/simulator/FilterBubbleTab';
export { TrackingSimulatorTab } from '@/features/simulator/TrackingSimulatorTab';
export { buildAdProfile, type AdProfile } from '@/features/tracking/profileEngine';
export {
  calculateFeedDiversity,
  computeBubbleFeed,
  createEmptyTopicInteractions,
  type BubbleFeedState,
  type TopicInteractionsMap,
} from '@/features/tracking/filterBubbleEngine';
export { PrivacyChecklist } from '@/features/quest/PrivacyChecklist';
export { PrivacyQuestQuiz } from '@/features/quest/PrivacyQuestQuiz';
export {
  computeChecklistProgress,
  evaluateQuestAnswers,
  resolveQuestLevel,
  type ChecklistProgress,
  type QuestEvaluation,
  type QuestLevel,
} from '@/features/quest/questEngine';
