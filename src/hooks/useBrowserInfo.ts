import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useScannerStore } from '@/store/useScannerStore';
import { collectBrowserInfo } from '@/utils/browserInfo';
import { buildBrowserFingerprint } from '@/utils/fingerprint';

const TYPING_LINE_KEYS = [
  'scanner.typing.step1',
  'scanner.typing.step2',
  'scanner.typing.step3',
  'scanner.typing.step4',
] as const;

export type TypingLineKey = (typeof TYPING_LINE_KEYS)[number];

/**
 * Хук управления сканером браузера и генерацией отпечатка устройства.
 * Запускает пошаговую анимацию печати, собирает данные локально и сохраняет их в Zustand.
 */
export function useBrowserInfo() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const status = useScannerStore((s) => s.status);
  const browserInfo = useScannerStore((s) => s.browserInfo);
  const fingerprint = useScannerStore((s) => s.fingerprint);
  const scannedAt = useScannerStore((s) => s.scannedAt);
  const setStatus = useScannerStore((s) => s.setStatus);
  const setResults = useScannerStore((s) => s.setResults);

  const [typingStepIndex, setTypingStepIndex] = useState<number>(0);
  const [typedCharsCount, setTypedCharsCount] = useState<number>(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const startScan = useCallback(async () => {
    clearTimers();
    setStatus('scanning');
    setTypingStepIndex(0);
    setTypedCharsCount(0);

    // Даём интерфейсу отрисовать экран сканирования до синхронных проверок Canvas/WebGL
    const infoPromise = new Promise<void>((resolve) => {
      const yieldTimer = window.setTimeout(resolve, 40);
      timersRef.current.push(yieldTimer);
    }).then(() => collectBrowserInfo());

    if (prefersReducedMotion) {
      const info = await infoPromise;
      const fp = buildBrowserFingerprint(info);
      setResults(info, fp);
      return;
    }

    // Пошаговый эффект печатающегося текста: каждая строка успевает допечататься целиком
    const stepDurationMs = 560;
    const stepInterval = window.setInterval(() => {
      setTypingStepIndex((prev) =>
        prev < TYPING_LINE_KEYS.length - 1 ? prev + 1 : prev,
      );
      setTypedCharsCount(0);
    }, stepDurationMs);

    const charInterval = window.setInterval(() => {
      setTypedCharsCount((prev) => prev + 3);
    }, 20);

    timersRef.current.push(stepInterval, charInterval);

    const [info] = await Promise.all([
      infoPromise,
      new Promise<void>((resolve) => {
        const doneTimer = window.setTimeout(
          resolve,
          stepDurationMs * TYPING_LINE_KEYS.length,
        );
        timersRef.current.push(doneTimer);
      }),
    ]);

    clearTimers();
    const fp = buildBrowserFingerprint(info);
    setResults(info, fp);
  }, [clearTimers, prefersReducedMotion, setResults, setStatus]);

  return {
    status,
    browserInfo,
    fingerprint,
    scannedAt,
    typingLineKeys: TYPING_LINE_KEYS,
    typingStepIndex,
    typedCharsCount,
    startScan,
  };
}
