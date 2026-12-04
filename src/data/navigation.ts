export interface NavRouteItem {
  path: string;
  labelKey:
    | 'nav.home'
    | 'nav.scanner'
    | 'nav.simulator'
    | 'nav.tools'
    | 'nav.quest'
    | 'nav.kz'
    | 'nav.report'
    | 'nav.rights'
    | 'nav.sources';
}

/** Маршруты верхней навигации и подвала */
export const NAV_ROUTES: readonly NavRouteItem[] = [
  { path: '/scanner', labelKey: 'nav.scanner' },
  { path: '/simulator', labelKey: 'nav.simulator' },
  { path: '/tools', labelKey: 'nav.tools' },
  { path: '/quest', labelKey: 'nav.quest' },
  { path: '/kz', labelKey: 'nav.kz' },
  { path: '/report', labelKey: 'nav.report' },
  { path: '/rights', labelKey: 'nav.rights' },
  { path: '/sources', labelKey: 'nav.sources' },
] as const;

export interface OrbitPacketConfig {
  id: 'cookies' | 'ip' | 'geolocation' | 'device';
  labelKey:
    | 'packets.cookies.label'
    | 'packets.ip.label'
    | 'packets.geolocation.label'
    | 'packets.device.label';
  hintKey:
    | 'packets.cookies.hint'
    | 'packets.ip.hint'
    | 'packets.geolocation.hint'
    | 'packets.device.hint';
  colorHex: string;
  orbitRadius: number;
  orbitSpeed: number;
  tiltX: number;
  tiltZ: number;
  initialAngle: number;
  yOffset: number;
}

/** Конфигурация орбитальных пакетов данных вокруг цифрового двойника */
export const ORBIT_PACKETS: readonly OrbitPacketConfig[] = [
  {
    id: 'cookies',
    labelKey: 'packets.cookies.label',
    hintKey: 'packets.cookies.hint',
    colorHex: '#22d3ee',
    orbitRadius: 1.72,
    orbitSpeed: 0.42,
    tiltX: 0.34,
    tiltZ: -0.22,
    initialAngle: 0.35,
    yOffset: 0.45,
  },
  {
    id: 'ip',
    labelKey: 'packets.ip.label',
    hintKey: 'packets.ip.hint',
    colorHex: '#a78bfa',
    orbitRadius: 1.96,
    orbitSpeed: -0.34,
    tiltX: -0.28,
    tiltZ: 0.32,
    initialAngle: 1.95,
    yOffset: -0.12,
  },
  {
    id: 'geolocation',
    labelKey: 'packets.geolocation.label',
    hintKey: 'packets.geolocation.hint',
    colorHex: '#34d399',
    orbitRadius: 1.62,
    orbitSpeed: 0.38,
    tiltX: 0.45,
    tiltZ: 0.28,
    initialAngle: 3.55,
    yOffset: 0.14,
  },
  {
    id: 'device',
    labelKey: 'packets.device.label',
    hintKey: 'packets.device.hint',
    colorHex: '#38bdf8',
    orbitRadius: 2.08,
    orbitSpeed: -0.29,
    tiltX: -0.36,
    tiltZ: -0.26,
    initialAngle: 5.05,
    yOffset: -0.4,
  },
] as const;
