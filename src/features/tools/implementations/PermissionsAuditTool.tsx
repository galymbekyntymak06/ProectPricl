import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import {
  RussianOnlyNote,
  SectionTitle,
  StepChecklist,
  cardClass,
  usePersistentChecks,
  type StepItem,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';

type PermissionKey =
  | 'geolocation'
  | 'camera'
  | 'microphone'
  | 'notifications'
  | 'clipboard-read'
  | 'persistent-storage';
type PermissionStatus = 'granted' | 'prompt' | 'denied' | 'unsupported';

const PERMISSIONS: readonly PermissionKey[] = [
  'geolocation',
  'camera',
  'microphone',
  'notifications',
  'clipboard-read',
  'persistent-storage',
];

async function queryPermission(name: PermissionKey): Promise<PermissionStatus> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'unsupported';
  }
  try {
    const result = await navigator.permissions.query({ name } as PermissionDescriptor);
    return result.state as PermissionStatus;
  } catch {
    return 'unsupported';
  }
}

function detectBrowser(): 'chrome' | 'firefox' | 'safari' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Edg\/|Chrome\/|CriOS\//.test(ua)) return 'chrome';
  if (/Safari\//.test(ua)) return 'safari';
  return 'other';
}

const PHONE_STEPS: readonly StepItem[] = [
  {
    id: 'android-manager',
    title: 'Android: откройте «Диспетчер разрешений»',
    path: 'Настройки → Безопасность и конфиденциальность → Конфиденциальность → Диспетчер разрешений',
    body: 'Название пунктов зависит от производителя (Samsung, Xiaomi и др.). Если не находите — введите «разрешения» в поиске настроек.',
  },
  {
    id: 'iphone-privacy',
    title: 'iPhone: откройте «Конфиденциальность и безопасность»',
    path: 'Настройки → Конфиденциальность и безопасность',
    body: 'Здесь по категориям видно, каким приложениям доступны геопозиция, контакты, фото, микрофон и камера.',
  },
  {
    id: 'location',
    title: 'Геолокация: «Только при использовании» или «Никогда»',
    body: 'Постоянный доступ («Всегда») нужен разве что навигатору и приложению для поиска телефона. Для такси и доставки достаточно «при использовании». На iPhone выключите «Точная геопозиция» там, где она не нужна.',
  },
  {
    id: 'mic-camera',
    title: 'Микрофон и камера — только мессенджерам и камере',
    body: 'Фонарик, игры, сканеры QR-кодов и «очистители памяти» не должны слышать и видеть вас. Отзовите доступ, при необходимости приложение спросит снова.',
  },
  {
    id: 'contacts-sms',
    title: 'Контакты и SMS — особенно внимательно',
    body: 'Доступ к SMS позволяет читать коды подтверждения. Его не должно быть ни у одного приложения, кроме официального приложения «Сообщения».',
  },
  {
    id: 'accessibility',
    title: 'Android: проверьте «Специальные возможности»',
    path: 'Настройки → Специальные возможности → Установленные приложения',
    body: 'Вредоносные программы просят этот доступ, чтобы нажимать кнопки за вас и читать экран. Если там есть незнакомое приложение — отключите и удалите его.',
  },
  {
    id: 'unknown-sources',
    title: 'Android: запретите установку из неизвестных источников',
    path: 'Настройки → Приложения → Специальный доступ → Установка неизвестных приложений',
    body: 'Разрешение должно быть выключено у браузера и мессенджеров. Файлы .apk из чатов — частый способ заражения.',
  },
  {
    id: 'unused',
    title: 'Удалите приложения, которыми не пользовались 3 месяца',
    body: 'Каждое лишнее приложение — ещё один сборщик данных и потенциальная дыра. На Android включите «Удалять разрешения, если приложение не используется».',
  },
];

export function PermissionsAuditTool() {
  const { tx } = useLocalText();
  const [statuses, setStatuses] = useState<
    Partial<Record<PermissionKey, PermissionStatus>>
  >({});
  const [loading, setLoading] = useState(true);
  const { checked, toggle, reset } = usePersistentChecks(
    'privacy_twin_permissions_audit',
  );
  const browser = detectBrowser();

  const refresh = useCallback(async () => {
    setLoading(true);
    const entries = await Promise.all(
      PERMISSIONS.map(async (key) => [key, await queryPermission(key)] as const),
    );
    setStatuses(Object.fromEntries(entries));
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all(
      PERMISSIONS.map(async (key) => [key, await queryPermission(key)] as const),
    ).then((entries) => {
      if (active) {
        setStatuses(Object.fromEntries(entries));
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const label = (key: PermissionKey): string => {
    const map: Record<PermissionKey, string> = {
      geolocation: tx('Геолокация', 'Location'),
      camera: tx('Камера', 'Camera'),
      microphone: tx('Микрофон', 'Microphone'),
      notifications: tx('Уведомления', 'Notifications'),
      'clipboard-read': tx('Чтение буфера обмена', 'Clipboard read'),
      'persistent-storage': tx('Постоянное хранилище', 'Persistent storage'),
    };
    return map[key];
  };

  const statusBadge = (status: PermissionStatus | undefined) => {
    switch (status) {
      case 'granted':
        return <StatusBadge tone="amber">{tx('Разрешено', 'Granted')}</StatusBadge>;
      case 'denied':
        return <StatusBadge tone="green">{tx('Запрещено', 'Denied')}</StatusBadge>;
      case 'prompt':
        return (
          <StatusBadge tone="cyan">{tx('Спросит при запросе', 'Will ask')}</StatusBadge>
        );
      default:
        return (
          <StatusBadge tone="neutral">
            {tx('Не поддерживается', 'Not supported')}
          </StatusBadge>
        );
    }
  };

  const browserHint =
    browser === 'chrome'
      ? tx(
          'Chrome / Edge: Настройки → Конфиденциальность и безопасность → Настройки сайтов. Там видно, каким сайтам вы уже разрешили камеру, микрофон, геолокацию и уведомления.',
          'Chrome / Edge: Settings → Privacy and security → Site settings shows which sites already have camera, microphone, location and notifications.',
        )
      : browser === 'firefox'
        ? tx(
            'Firefox: Настройки → Приватность и защита → раздел «Разрешения» → кнопки «Параметры…» у каждого типа доступа.',
            'Firefox: Settings → Privacy & Security → Permissions → “Settings…” next to each type.',
          )
        : browser === 'safari'
          ? tx(
              'Safari на Mac: Safari → Настройки → Веб-сайты. На iPhone: Настройки → Приложения → Safari → «Настройки для веб-сайтов».',
              'Safari on Mac: Safari → Settings → Websites. On iPhone: Settings → Apps → Safari → Settings for Websites.',
            )
          : tx(
              'Откройте настройки браузера и найдите раздел «Разрешения» или «Настройки сайтов».',
              'Open your browser settings and find “Permissions” or “Site settings”.',
            );

  return (
    <HudPanel padding="lg">
      <div className="space-y-6">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionTitle>
              {tx(
                'Что этот сайт может получить от вашего браузера',
                'What this site can get from your browser',
              )}
            </SectionTitle>
            <CyberButton
              variant="ghost"
              size="sm"
              onClick={() => void refresh()}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              {tx('Обновить', 'Refresh')}
            </CyberButton>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {tx(
              'Мы ничего не запрашиваем — только читаем текущий статус через Permissions API. Так же это может сделать любой сайт.',
              'We do not request anything — we only read the current status via the Permissions API, just like any site can.',
            )}
          </p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-busy={loading}>
            {PERMISSIONS.map((key) => (
              <li
                key={key}
                className={`${cardClass} flex items-center justify-between gap-2`}
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {label(key)}
                </span>
                {loading ? (
                  <span className="text-xs text-[var(--text-muted)]">…</span>
                ) : (
                  statusBadge(statuses[key])
                )}
              </li>
            ))}
          </ul>
          <p
            className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
          >
            <strong className="text-[var(--text-primary)]">
              {tx(
                'Где посмотреть все сайты с доступом: ',
                'Where to review every site with access: ',
              )}
            </strong>
            {browserHint}
          </p>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionTitle>
              {tx(
                'Аудит разрешений на телефоне — 10 минут',
                'Phone permissions audit — 10 minutes',
              )}
            </SectionTitle>
            <button
              type="button"
              onClick={reset}
              className="cursor-pointer text-xs text-[var(--text-muted)] underline"
            >
              {tx('Сбросить отметки', 'Reset')}
            </button>
          </div>
          <RussianOnlyNote />
          <StepChecklist steps={PHONE_STEPS} checked={checked} onToggle={toggle} />
        </section>
      </div>
    </HudPanel>
  );
}
