import { useId, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { HudPanel } from '@/components/ui';
import {
  RussianOnlyNote,
  cardClass,
  inputClass,
  labelClass,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';

const HEADERS: readonly { name: string; why: string }[] = [
  {
    name: 'Strict-Transport-Security (HSTS)',
    why: 'Заставляет браузер всегда открывать сайт по HTTPS. Без него в публичном Wi-Fi соединение можно перехватить и подменить.',
  },
  {
    name: 'Content-Security-Policy (CSP)',
    why: 'Ограничивает, откуда сайт может загружать скрипты. Главная защита от внедрения вредоносного кода (XSS).',
  },
  {
    name: 'X-Frame-Options / frame-ancestors',
    why: 'Не даёт встроить сайт в чужую страницу и заставить вас нажать невидимую кнопку (кликджекинг).',
  },
  {
    name: 'Referrer-Policy',
    why: 'Определяет, какой адрес страницы передаётся другим сайтам при переходе. Защищает от утечки токенов и личных путей в URL.',
  },
  {
    name: 'X-Content-Type-Options: nosniff',
    why: 'Запрещает браузеру «угадывать» тип файла и исполнять загруженную картинку как скрипт.',
  },
  {
    name: 'Permissions-Policy',
    why: 'Отключает для сайта и встроенных виджетов ненужные функции: камеру, микрофон, геолокацию.',
  },
];

function normalizeHost(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return url.hostname.includes('.') ? url.hostname : null;
  } catch {
    return null;
  }
}

export function HeadersCheckTool() {
  const { tx } = useLocalText();
  const inputId = useId();
  const [value, setValue] = useState('');
  const host = normalizeHost(value);

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <div>
          <label htmlFor={inputId} className={labelClass}>
            {tx('Адрес сайта для проверки', 'Website to check')}
          </label>
          <input
            id={inputId}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="example.kz"
            className={`${inputClass} mt-2 font-mono`}
          />
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {tx(
              'Браузер не может сам прочитать заголовки чужого сайта (это запрещает политика CORS), поэтому проверка выполняется открытыми сервисами. Нажимая ссылку, вы передаёте им только адрес сайта.',
              'A browser cannot read another site’s headers by itself (CORS), so the check runs on open services. Clicking a link sends them only the site address.',
            )}
          </p>
        </div>

        {host ? (
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://developer.mozilla.org/en-US/observatory/analyze?host=${encodeURIComponent(host)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 py-2 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-bg-hover)]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Mozilla HTTP Observatory: {host}
            </a>
            <a
              href={`https://securityheaders.com/?q=${encodeURIComponent(host)}&followRedirects=on`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              securityheaders.com: {host}
            </a>
          </div>
        ) : null}

        <div className="space-y-2">
          <RussianOnlyNote />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {tx('Что означают заголовки в отчёте', 'What the headers in the report mean')}
          </p>
          <ul className="grid gap-2 md:grid-cols-2">
            {HEADERS.map((header) => (
              <li key={header.name} className={cardClass}>
                <p className="font-mono text-xs font-semibold text-[var(--accent-cyan)]">
                  {header.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {header.why}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-xs text-[var(--text-muted)]">
            {tx(
              'Оценка «F» не значит, что сайт взломан, но говорит о слабой защите. Не вводите на таких сайтах данные карты и пароли от важных аккаунтов.',
              'An “F” grade does not mean the site is hacked, but it signals weak protection. Avoid entering card data or important passwords there.',
            )}
          </p>
        </div>
      </div>
    </HudPanel>
  );
}
