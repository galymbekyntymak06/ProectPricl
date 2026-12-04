import type { BrowserInfoSnapshot } from '@/utils/browserInfo';

export interface FingerprintSignals {
  canvasSignature: string;
  webglVendor: string;
  webglRenderer: string;
  webglExtensionsCount: number;
  installedFonts: string[];
  screenResolution: string;
  pixelRatio: number;
  colorDepth: number;
  timezone: string;
  language: string;
  platform: string;
  cpuCores: number;
  deviceMemoryGb: number;
  maxTouchPoints: number;
}

export type UniquenessLevel = 'low' | 'medium' | 'high';

export interface FingerprintReport {
  hash: string;
  uniquenessPercent: number;
  uniquenessLevel: UniquenessLevel;
  detectedFontsCount: number;
  detectedFontsSample: string[];
  canvasSupported: boolean;
  webglSignatureLabel: string;
}

const CANDIDATE_FONTS: readonly string[] = [
  'Arial',
  'Verdana',
  'Times New Roman',
  'Georgia',
  'Courier New',
  'Trebuchet MS',
  'Segoe UI',
  'Roboto',
  'Ubuntu',
  'DejaVu Sans',
  'Liberation Sans',
  'Helvetica Neue',
  'SF Pro Text',
  'Consolas',
];

/**
 * Детерминированное двойное FNV-1a хеширование (64-битный отпечаток в hex).
 * Работает синхронно и даёт стабильный результат в браузере и тестах.
 */
export function fnv1aHex(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5 ^ 0x9e3779b9;

  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);

    h2 ^= code + ((i + 1) & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }

  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${part1}${part2}`.toUpperCase();
}

/**
 * Формирует стабильный хеш отпечатка браузера по параметрам canvas, WebGL,
 * шрифтов и характеристик устройства.
 */
export function computeFingerprintHash(signals: FingerprintSignals): string {
  const normalizedFonts = [...signals.installedFonts].sort().join(',');
  const canonicalPayload = [
    `canvas=${signals.canvasSignature}`,
    `webglV=${signals.webglVendor}`,
    `webglR=${signals.webglRenderer}`,
    `webglExt=${signals.webglExtensionsCount}`,
    `fonts=${normalizedFonts}`,
    `res=${signals.screenResolution}`,
    `dpr=${signals.pixelRatio}`,
    `depth=${signals.colorDepth}`,
    `tz=${signals.timezone}`,
    `lang=${signals.language}`,
    `plat=${signals.platform}`,
    `cpu=${signals.cpuCores}`,
    `mem=${signals.deviceMemoryGb}`,
    `touch=${signals.maxTouchPoints}`,
  ].join('|');

  const firstHalf = fnv1aHex(canonicalPayload);
  const secondHalf = fnv1aHex(`salt-v2:${canonicalPayload}`);
  return `${firstHalf}-${secondHalf}`;
}

/**
 * Оценивает относительную уникальность комбинации параметров (от 15 до 98%).
 */
export function estimateUniquenessScore(signals: FingerprintSignals): {
  percent: number;
  level: UniquenessLevel;
} {
  let score = 20;

  if (signals.canvasSignature && signals.canvasSignature !== 'unavailable') {
    score += 22;
  }
  if (signals.webglRenderer && signals.webglRenderer !== 'unavailable') {
    score += 18;
  }
  if (signals.webglExtensionsCount > 0) {
    score += Math.min(10, Math.round(signals.webglExtensionsCount / 4));
  }
  if (signals.installedFonts.length > 0) {
    score += Math.min(14, signals.installedFonts.length * 2);
  }
  if (signals.cpuCores > 0) {
    score += 5;
  }
  if (signals.deviceMemoryGb > 0) {
    score += 4;
  }
  if (signals.pixelRatio > 1) {
    score += 4;
  }
  if (signals.maxTouchPoints > 0) {
    score += 3;
  }

  const bounded = Math.max(15, Math.min(98, score));
  const level: UniquenessLevel =
    bounded >= 75 ? 'high' : bounded >= 48 ? 'medium' : 'low';

  return { percent: bounded, level };
}

/** Снимает сигнатуру рендеринга 2D-canvas (различается на разных GPU и ОС) */
export function collectCanvasSignature(): string {
  if (typeof document === 'undefined') {
    return 'unavailable';
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return 'unavailable';
    }

    ctx.textBaseline = 'top';
    ctx.font = '14px Arial, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 240, 60);

    ctx.fillStyle = '#22d3ee';
    ctx.fillText('PrivacyTwin#Canvas2D', 10, 10);

    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(195, 30, 18, 0, Math.PI * 1.65);
    ctx.stroke();

    const dataUrl = canvas.toDataURL();
    if (!dataUrl || dataUrl === 'data:,') {
      return 'unavailable';
    }
    return fnv1aHex(dataUrl);
  } catch {
    return 'unavailable';
  }
}

/** Собирает параметры WebGL (вендор, видеокарта, число расширений) */
export function collectWebGLFingerprint(): {
  vendor: string;
  renderer: string;
  extensionsCount: number;
} {
  if (typeof document === 'undefined') {
    return { vendor: 'unavailable', renderer: 'unavailable', extensionsCount: 0 };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { vendor: 'unavailable', renderer: 'unavailable', extensionsCount: 0 };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const vendorRaw = debugInfo
      ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)
      : gl.getParameter(gl.VENDOR);
    const rendererRaw = debugInfo
      ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    const extensionsCount = gl.getSupportedExtensions()?.length ?? 0;

    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return {
      vendor: typeof vendorRaw === 'string' && vendorRaw ? vendorRaw : 'unknown',
      renderer: typeof rendererRaw === 'string' && rendererRaw ? rendererRaw : 'unknown',
      extensionsCount,
    };
  } catch {
    return { vendor: 'unavailable', renderer: 'unavailable', extensionsCount: 0 };
  }
}

/** Определяет установленные шрифты по разнице метрик текста относительно базовых */
export function detectInstalledFonts(): string[] {
  if (typeof document === 'undefined' || !document.body) {
    return [];
  }

  try {
    const baseFonts = ['monospace', 'sans-serif', 'serif'] as const;
    const testString = 'mmmmmmmmmmlli1234567890';
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '-9999px';
    container.style.visibility = 'hidden';
    container.style.pointerEvents = 'none';

    const span = document.createElement('span');
    span.style.fontSize = '48px';
    span.style.whiteSpace = 'nowrap';
    span.textContent = testString;
    container.appendChild(span);
    document.body.appendChild(container);

    const baseMetrics = new Map<string, { width: number; height: number }>();
    for (const base of baseFonts) {
      span.style.fontFamily = base;
      baseMetrics.set(base, {
        width: span.offsetWidth,
        height: span.offsetHeight,
      });
    }

    const detected: string[] = [];
    for (const font of CANDIDATE_FONTS) {
      let matched = false;
      for (const base of baseFonts) {
        span.style.fontFamily = `'${font}', ${base}`;
        const baseline = baseMetrics.get(base);
        if (
          baseline &&
          (span.offsetWidth !== baseline.width || span.offsetHeight !== baseline.height)
        ) {
          matched = true;
          break;
        }
      }
      if (matched) {
        detected.push(font);
      }
    }

    document.body.removeChild(container);
    return detected;
  } catch {
    return [];
  }
}

/**
 * Собирает все сигналы отпечатка браузера и возвращает готовый отчёт.
 */
export function buildBrowserFingerprint(info: BrowserInfoSnapshot): FingerprintReport {
  const canvasSignature = collectCanvasSignature();
  const webglFp = collectWebGLFingerprint();
  const installedFonts = detectInstalledFonts();

  const colorDepth =
    typeof window !== 'undefined' && typeof window.screen?.colorDepth === 'number'
      ? window.screen.colorDepth
      : 24;

  const signals: FingerprintSignals = {
    canvasSignature,
    webglVendor: webglFp.vendor,
    webglRenderer: webglFp.renderer,
    webglExtensionsCount: webglFp.extensionsCount,
    installedFonts,
    screenResolution:
      info.screenWidth && info.screenHeight
        ? `${info.screenWidth}x${info.screenHeight}`
        : 'unknown',
    pixelRatio: info.pixelRatio ?? 1,
    colorDepth,
    timezone: info.timezone ?? 'unknown',
    language: info.language ?? 'unknown',
    platform: info.platform ?? 'unknown',
    cpuCores: info.cpuCores ?? 0,
    deviceMemoryGb: info.deviceMemoryGb ?? 0,
    maxTouchPoints: info.maxTouchPoints,
  };

  const hash = computeFingerprintHash(signals);
  const { percent, level } = estimateUniquenessScore(signals);

  return {
    hash,
    uniquenessPercent: percent,
    uniquenessLevel: level,
    detectedFontsCount: installedFonts.length,
    detectedFontsSample: installedFonts.slice(0, 6),
    canvasSupported: canvasSignature !== 'unavailable',
    webglSignatureLabel:
      webglFp.renderer !== 'unavailable'
        ? webglFp.renderer
        : (info.webgl.renderer ?? 'unavailable'),
  };
}
