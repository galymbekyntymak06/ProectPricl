import { BACKGROUND_PALETTES } from '@/components/background/config';
import { useAppStore } from '@/store/useAppStore';

/**
 * Статическая подложка до загрузки ленивого чанка BackgroundScene.
 * Исключает скачки вёрстки (CLS = 0) и не блокирует первый экран (LCP).
 */
export function BackgroundStaticFallback() {
  const theme = useAppStore((s) => s.theme);
  const palette = BACKGROUND_PALETTES[theme].cyan;

  return (
    <div
      aria-hidden="true"
      className="background-scene pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
      style={{ background: palette.baseGradient }}
    />
  );
}
