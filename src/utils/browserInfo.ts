export type DeviceKind = 'desktop' | 'tablet' | 'mobile';
export type DntStatus = 'enabled' | 'disabled' | 'unspecified';
export type SystemColorScheme = 'dark' | 'light' | 'no-preference';

export interface BatterySnapshot {
  levelPercent: number;
  charging: boolean;
}

export interface WebGLInfoSnapshot {
  supported: boolean;
  renderer: string | null;
  vendor: string | null;
}

/**
 * Структурированный снимок данных о браузере и устройстве.
 * Хранит сырые значения, чтобы интерфейс мог мгновенно переключаться между RU и EN.
 */
export interface BrowserInfoSnapshot {
  browserName: string;
  osName: string;
  language: string | null;
  timezone: string | null;
  screenWidth: number | null;
  screenHeight: number | null;
  pixelRatio: number | null;
  deviceKind: DeviceKind;
  cpuCores: number | null;
  deviceMemoryGb: number | null;
  battery: BatterySnapshot | null;
  connectionType: string | null;
  cookiesEnabled: boolean | null;
  doNotTrack: DntStatus;
  webgl: WebGLInfoSnapshot;
  systemTheme: SystemColorScheme;
  platform: string | null;
  maxTouchPoints: number;
}

interface NavigatorWithExtras extends Navigator {
  deviceMemory?: number;
  msDoNotTrack?: string;
  connection?: {
    effectiveType?: string;
    type?: string;
  };
  mozConnection?: {
    effectiveType?: string;
    type?: string;
  };
  webkitConnection?: {
    effectiveType?: string;
    type?: string;
  };
  getBattery?: () => Promise<{
    level: number;
    charging: boolean;
  }>;
}

/** Определяет название браузера по User-Agent без внешних библиотек */
export function parseBrowserName(userAgent: string): string {
  if (!userAgent) {
    return 'Unknown';
  }
  if (/Edg\//i.test(userAgent)) return 'Microsoft Edge';
  if (/OPR\//i.test(userAgent) || /Opera/i.test(userAgent)) return 'Opera';
  if (/YaBrowser/i.test(userAgent)) return 'Yandex Browser';
  if (/Firefox\//i.test(userAgent)) return 'Mozilla Firefox';
  if (/Chrome\//i.test(userAgent) && !/Chromium/i.test(userAgent)) return 'Google Chrome';
  if (/Chromium\//i.test(userAgent)) return 'Chromium';
  if (/Safari\//i.test(userAgent) && !/Chrome/i.test(userAgent)) return 'Safari';
  return 'Browser';
}

/** Определяет операционную систему по User-Agent */
export function parseOsName(userAgent: string): string {
  if (!userAgent) {
    return 'Unknown';
  }
  if (/Windows NT 10/i.test(userAgent)) return 'Windows 10/11';
  if (/Windows/i.test(userAgent)) return 'Windows';
  if (/Android/i.test(userAgent)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iOS / iPadOS';
  if (/Mac OS X|Macintosh/i.test(userAgent)) return 'macOS';
  if (/Linux/i.test(userAgent)) return 'Linux';
  if (/CrOS/i.test(userAgent)) return 'ChromeOS';
  return 'Unknown OS';
}

/** Определяет тип устройства на основе User-Agent и размеров экрана */
export function detectDeviceKind(
  userAgent: string,
  screenWidth: number | null,
  maxTouchPoints: number,
): DeviceKind {
  if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent)) {
    return 'tablet';
  }
  if (/Mobi|Android.*Mobile|iPhone|iPod/i.test(userAgent)) {
    return 'mobile';
  }
  if (
    maxTouchPoints > 1 &&
    screenWidth !== null &&
    screenWidth >= 600 &&
    screenWidth <= 1180
  ) {
    return 'tablet';
  }
  return 'desktop';
}

/** Читает статус Do Not Track в разных браузерах */
export function readDoNotTrackStatus(nav: NavigatorWithExtras): DntStatus {
  const raw =
    nav.doNotTrack ??
    (typeof window !== 'undefined'
      ? (window as Window & { doNotTrack?: string }).doNotTrack
      : undefined) ??
    nav.msDoNotTrack;

  if (raw === '1' || raw === 'yes') {
    return 'enabled';
  }
  if (raw === '0' || raw === 'no') {
    return 'disabled';
  }
  return 'unspecified';
}

/** Безопасно получает информацию о WebGL и видеокарте, освобождая пробный контекст */
export function collectWebGLInfo(): WebGLInfoSnapshot {
  if (typeof document === 'undefined') {
    return { supported: false, renderer: null, vendor: null };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (!gl) {
      return { supported: false, renderer: null, vendor: null };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererRaw = debugInfo
      ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    const vendorRaw = debugInfo
      ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)
      : gl.getParameter(gl.VENDOR);

    const renderer =
      typeof rendererRaw === 'string' && rendererRaw.trim().length > 0
        ? rendererRaw.trim()
        : null;
    const vendor =
      typeof vendorRaw === 'string' && vendorRaw.trim().length > 0
        ? vendorRaw.trim()
        : null;

    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return {
      supported: true,
      renderer,
      vendor,
    };
  } catch {
    return { supported: false, renderer: null, vendor: null };
  }
}

/** Безопасно определяет системную цветовую схему пользователя */
export function detectSystemColorScheme(): SystemColorScheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'no-preference';
  }
  try {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    if (window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'no-preference';
  } catch {
    return 'no-preference';
  }
}

/**
 * Собирает доступные технические параметры браузера и устройства исключительно локально.
 * Недоступные API безопасно возвращают null, не вызывая ошибок в консоли.
 */
export async function collectBrowserInfo(): Promise<BrowserInfoSnapshot> {
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as NavigatorWithExtras;
  const userAgent = typeof nav.userAgent === 'string' ? nav.userAgent : '';

  const screenWidth =
    typeof window !== 'undefined' && typeof window.screen?.width === 'number'
      ? window.screen.width
      : null;
  const screenHeight =
    typeof window !== 'undefined' && typeof window.screen?.height === 'number'
      ? window.screen.height
      : null;
  const pixelRatio =
    typeof window !== 'undefined' && typeof window.devicePixelRatio === 'number'
      ? Number(window.devicePixelRatio.toFixed(2))
      : null;

  let timezone: string | null = null;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    timezone = typeof tz === 'string' && tz.length > 0 ? tz : null;
  } catch {
    timezone = null;
  }

  let battery: BatterySnapshot | null = null;
  if (typeof nav.getBattery === 'function') {
    try {
      const batteryManager = await nav.getBattery();
      if (batteryManager && typeof batteryManager.level === 'number') {
        battery = {
          levelPercent: Math.round(batteryManager.level * 100),
          charging: Boolean(batteryManager.charging),
        };
      }
    } catch {
      battery = null;
    }
  }

  const netConn = nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
  const connectionType =
    netConn && (netConn.effectiveType || netConn.type)
      ? [netConn.effectiveType, netConn.type].filter(Boolean).join(' / ')
      : null;

  const maxTouchPoints = typeof nav.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0;

  return {
    browserName: parseBrowserName(userAgent),
    osName: parseOsName(userAgent),
    language:
      Array.isArray(nav.languages) && nav.languages.length > 0
        ? nav.languages.slice(0, 3).join(', ')
        : typeof nav.language === 'string' && nav.language.length > 0
          ? nav.language
          : null,
    timezone,
    screenWidth,
    screenHeight,
    pixelRatio,
    deviceKind: detectDeviceKind(userAgent, screenWidth, maxTouchPoints),
    cpuCores:
      typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0
        ? nav.hardwareConcurrency
        : null,
    deviceMemoryGb:
      typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0
        ? nav.deviceMemory
        : null,
    battery,
    connectionType,
    cookiesEnabled: typeof nav.cookieEnabled === 'boolean' ? nav.cookieEnabled : null,
    doNotTrack: readDoNotTrackStatus(nav),
    webgl: collectWebGLInfo(),
    systemTheme: detectSystemColorScheme(),
    platform:
      typeof nav.platform === 'string' && nav.platform.trim().length > 0
        ? nav.platform.trim()
        : null,
    maxTouchPoints,
  };
}
