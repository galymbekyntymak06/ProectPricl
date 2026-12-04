import { create } from 'zustand';
import type { BrowserInfoSnapshot } from '@/utils/browserInfo';
import type { FingerprintReport } from '@/utils/fingerprint';

export type ScanStatus = 'idle' | 'scanning' | 'done';

interface ScannerState {
  status: ScanStatus;
  browserInfo: BrowserInfoSnapshot | null;
  fingerprint: FingerprintReport | null;
  scannedAt: number | null;
  setStatus: (status: ScanStatus) => void;
  setResults: (browserInfo: BrowserInfoSnapshot, fingerprint: FingerprintReport) => void;
  resetScan: () => void;
}

/**
 * Zustand-хранилище результатов локального сканирования.
 * Данные остаются исключительно в памяти браузера и используются в итоговом отчёте.
 */
export const useScannerStore = create<ScannerState>((set) => ({
  status: 'idle',
  browserInfo: null,
  fingerprint: null,
  scannedAt: null,
  setStatus: (status) => set({ status }),
  setResults: (browserInfo, fingerprint) =>
    set({
      status: 'done',
      browserInfo,
      fingerprint,
      scannedAt: Date.now(),
    }),
  resetScan: () =>
    set({
      status: 'idle',
      browserInfo: null,
      fingerprint: null,
      scannedAt: null,
    }),
}));
