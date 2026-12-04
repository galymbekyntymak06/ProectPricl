import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/** Проверяет, запущено ли приложение уже в установленном standalone-режиме */
function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const matchStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(matchStandalone || nav.standalone === true);
}

/** Определяет Safari / WebKit на iOS, где нет события beforeinstallprompt */
function detectIosDevice(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return /iPad|iPhone|iPod/i.test(navigator.userAgent) && !('MSStream' in window);
}

export interface UsePWAInstallResult {
  canInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  showIosHelp: boolean;
  setShowIosHelp: (open: boolean) => void;
  promptInstall: () => Promise<void>;
}

/**
 * Хук для управления установкой PWA: перехватывает beforeinstallprompt,
 * отслеживает standalone-режим и подсказывает шаги установки для iOS.
 */
export function usePWAInstall(): UsePWAInstallResult {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [showIosHelp, setShowIosHelp] = useState(false);
  const isIos = detectIosDevice();

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
      setShowIosHelp(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    if (isIos && !isInstalled) {
      setShowIosHelp(true);
    }
  }, [deferredPrompt, isIos, isInstalled]);

  return {
    canInstall: !isInstalled && (deferredPrompt !== null || isIos),
    isInstalled,
    isIos,
    showIosHelp,
    setShowIosHelp,
    promptInstall,
  };
}
