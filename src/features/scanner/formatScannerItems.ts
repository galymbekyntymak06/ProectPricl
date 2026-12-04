import type { TFunction } from 'i18next';
import type { BrowserInfoSnapshot } from '@/utils/browserInfo';

export interface ScannerCardDescriptor {
  id: string;
  title: string;
  value: string;
  isUnavailable: boolean;
  whySitesNeed: string;
  privacyRisk: string;
}

/**
 * Преобразует сырой снимок данных браузера в локализованные карточки для отображения.
 */
export function formatScannerItems(
  info: BrowserInfoSnapshot,
  t: TFunction,
): ScannerCardDescriptor[] {
  const unavailable = t('scanner.unavailable');

  const deviceLabel =
    info.deviceKind === 'mobile'
      ? t('scanner.values.mobile')
      : info.deviceKind === 'tablet'
        ? t('scanner.values.tablet')
        : t('scanner.values.desktop');

  const batteryLabel = info.battery
    ? `${info.battery.levelPercent}% (${
        info.battery.charging
          ? t('scanner.values.charging')
          : t('scanner.values.onBattery')
      })`
    : unavailable;

  const dntLabel =
    info.doNotTrack === 'enabled'
      ? t('scanner.values.dntEnabled')
      : info.doNotTrack === 'disabled'
        ? t('scanner.values.dntDisabled')
        : t('scanner.values.dntUnspecified');

  const themeLabel =
    info.systemTheme === 'dark'
      ? t('scanner.values.themeDark')
      : info.systemTheme === 'light'
        ? t('scanner.values.themeLight')
        : t('scanner.values.themeNoPref');

  const screenLabel =
    info.screenWidth !== null && info.screenHeight !== null
      ? `${info.screenWidth} × ${info.screenHeight}${
          info.pixelRatio !== null
            ? ` (${t('scanner.values.dprPrefix')} ${info.pixelRatio}x)`
            : ''
        }`
      : unavailable;

  const webglLabel = info.webgl.supported
    ? info.webgl.renderer
      ? `${t('scanner.values.webglSupported')} · ${info.webgl.renderer}`
      : t('scanner.values.webglSupported')
    : t('scanner.values.webglUnsupported');

  return [
    {
      id: 'browserOs',
      title: t('scanner.items.browserOs.title'),
      value: `${info.browserName} · ${info.osName}`,
      isUnavailable: false,
      whySitesNeed: t('scanner.items.browserOs.why'),
      privacyRisk: t('scanner.items.browserOs.risk'),
    },
    {
      id: 'language',
      title: t('scanner.items.language.title'),
      value: info.language ?? unavailable,
      isUnavailable: info.language === null,
      whySitesNeed: t('scanner.items.language.why'),
      privacyRisk: t('scanner.items.language.risk'),
    },
    {
      id: 'timezone',
      title: t('scanner.items.timezone.title'),
      value: info.timezone ?? unavailable,
      isUnavailable: info.timezone === null,
      whySitesNeed: t('scanner.items.timezone.why'),
      privacyRisk: t('scanner.items.timezone.risk'),
    },
    {
      id: 'screen',
      title: t('scanner.items.screen.title'),
      value: screenLabel,
      isUnavailable: info.screenWidth === null || info.screenHeight === null,
      whySitesNeed: t('scanner.items.screen.why'),
      privacyRisk: t('scanner.items.screen.risk'),
    },
    {
      id: 'deviceType',
      title: t('scanner.items.deviceType.title'),
      value: deviceLabel,
      isUnavailable: false,
      whySitesNeed: t('scanner.items.deviceType.why'),
      privacyRisk: t('scanner.items.deviceType.risk'),
    },
    {
      id: 'cpuCores',
      title: t('scanner.items.cpuCores.title'),
      value:
        info.cpuCores !== null
          ? t('scanner.values.cores', { count: info.cpuCores })
          : unavailable,
      isUnavailable: info.cpuCores === null,
      whySitesNeed: t('scanner.items.cpuCores.why'),
      privacyRisk: t('scanner.items.cpuCores.risk'),
    },
    {
      id: 'deviceMemory',
      title: t('scanner.items.deviceMemory.title'),
      value:
        info.deviceMemoryGb !== null
          ? `~${info.deviceMemoryGb} ${t('scanner.values.gbSuffix')}`
          : unavailable,
      isUnavailable: info.deviceMemoryGb === null,
      whySitesNeed: t('scanner.items.deviceMemory.why'),
      privacyRisk: t('scanner.items.deviceMemory.risk'),
    },
    {
      id: 'battery',
      title: t('scanner.items.battery.title'),
      value: batteryLabel,
      isUnavailable: info.battery === null,
      whySitesNeed: t('scanner.items.battery.why'),
      privacyRisk: t('scanner.items.battery.risk'),
    },
    {
      id: 'connection',
      title: t('scanner.items.connection.title'),
      value: info.connectionType ?? unavailable,
      isUnavailable: info.connectionType === null,
      whySitesNeed: t('scanner.items.connection.why'),
      privacyRisk: t('scanner.items.connection.risk'),
    },
    {
      id: 'cookies',
      title: t('scanner.items.cookies.title'),
      value:
        info.cookiesEnabled === null
          ? unavailable
          : info.cookiesEnabled
            ? t('scanner.values.enabled')
            : t('scanner.values.disabled'),
      isUnavailable: info.cookiesEnabled === null,
      whySitesNeed: t('scanner.items.cookies.why'),
      privacyRisk: t('scanner.items.cookies.risk'),
    },
    {
      id: 'doNotTrack',
      title: t('scanner.items.doNotTrack.title'),
      value: dntLabel,
      isUnavailable: false,
      whySitesNeed: t('scanner.items.doNotTrack.why'),
      privacyRisk: t('scanner.items.doNotTrack.risk'),
    },
    {
      id: 'webgl',
      title: t('scanner.items.webgl.title'),
      value: webglLabel,
      isUnavailable: !info.webgl.supported,
      whySitesNeed: t('scanner.items.webgl.why'),
      privacyRisk: t('scanner.items.webgl.risk'),
    },
    {
      id: 'systemTheme',
      title: t('scanner.items.systemTheme.title'),
      value: themeLabel,
      isUnavailable: false,
      whySitesNeed: t('scanner.items.systemTheme.why'),
      privacyRisk: t('scanner.items.systemTheme.risk'),
    },
  ];
}
