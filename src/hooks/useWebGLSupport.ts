import { useMemo } from 'react';
import { detectWebGLCapabilities, type WebGLCapabilities } from '@/utils/webgl';

/**
 * Возвращает мемоизированный результат проверки доступности WebGL и типа рендеринга.
 */
export function useWebGLSupport(): WebGLCapabilities {
  return useMemo(() => detectWebGLCapabilities(), []);
}
