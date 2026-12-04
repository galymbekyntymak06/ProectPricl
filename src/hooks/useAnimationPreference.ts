import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useAppStore } from '@/store/useAppStore';

export interface AnimationPreferenceState {
  /** Ручной переключатель «Анимации: вкл/выкл», сохранённый в localStorage */
  animationsEnabled: boolean;
  /** Системная настройка ОС prefers-reduced-motion: reduce */
  prefersReducedMotion: boolean;
  /** Итоговое разрешение на воспроизведение анимаций */
  shouldAnimate: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;
  toggleAnimations: () => void;
}

/**
 * Единый хук управления анимациями в интерфейсе и фоне:
 * объединяет пользовательский переключатель «Анимации: вкл/выкл»
 * и системную настройку prefers-reduced-motion.
 */
export function useAnimationPreference(): AnimationPreferenceState {
  const animationsEnabled = useAppStore((s) => s.animationsEnabled);
  const setAnimationsEnabled = useAppStore((s) => s.setAnimationsEnabled);
  const toggleAnimations = useAppStore((s) => s.toggleAnimations);
  const prefersReducedMotion = usePrefersReducedMotion();

  return {
    animationsEnabled,
    prefersReducedMotion,
    shouldAnimate: animationsEnabled && !prefersReducedMotion,
    setAnimationsEnabled,
    toggleAnimations,
  };
}
