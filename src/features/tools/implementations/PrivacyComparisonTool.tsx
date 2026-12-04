import { useState } from 'react';
import { HudPanel } from '@/components/ui';
import { RussianOnlyNote, cardClass } from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';

type Verdict = 'good' | 'mixed' | 'bad';

interface ComparisonCell {
  text: string;
  verdict: Verdict;
}

interface ComparisonTable {
  id: string;
  title: string;
  columns: readonly string[];
  rows: readonly { label: string; cells: readonly ComparisonCell[] }[];
  advice: string;
}

/**
 * Сравнение по настройкам по умолчанию (состояние на конец 2026 года).
 * Учитываются только проверяемые свойства, а не маркетинговые обещания.
 */
const TABLES: readonly ComparisonTable[] = [
  {
    id: 'messengers',
    title: 'Мессенджеры',
    columns: ['Signal', 'WhatsApp', 'Telegram'],
    rows: [
      {
        label: 'Сквозное шифрование личных чатов по умолчанию',
        cells: [
          { text: 'Да', verdict: 'good' },
          { text: 'Да', verdict: 'good' },
          {
            text: 'Нет — только «секретные чаты», их нужно создавать вручную',
            verdict: 'bad',
          },
        ],
      },
      {
        label: 'Сквозное шифрование групп',
        cells: [
          { text: 'Да', verdict: 'good' },
          { text: 'Да', verdict: 'good' },
          { text: 'Нет', verdict: 'bad' },
        ],
      },
      {
        label: 'Где хранится переписка',
        cells: [
          { text: 'Только на ваших устройствах', verdict: 'good' },
          {
            text: 'На устройствах; резервную копию в облаке можно зашифровать',
            verdict: 'mixed',
          },
          { text: 'Обычные чаты — на серверах Telegram', verdict: 'bad' },
        ],
      },
      {
        label: 'Открытый исходный код приложений',
        cells: [
          { text: 'Да', verdict: 'good' },
          { text: 'Нет', verdict: 'bad' },
          { text: 'Да', verdict: 'good' },
        ],
      },
      {
        label: 'Можно не показывать номер телефона',
        cells: [
          { text: 'Да, через имя пользователя', verdict: 'good' },
          {
            text: 'Имена пользователей вводятся постепенно с 2026 года; до этого номер виден собеседникам',
            verdict: 'mixed',
          },
          { text: 'Да, настройкой «Номер телефона → Никто»', verdict: 'good' },
        ],
      },
    ],
    advice:
      'Для личной и рабочей переписки с чувствительными данными — Signal. Если все близкие в WhatsApp, включите двухшаговую проверку и зашифрованную резервную копию. В Telegram не пересылайте документы и коды в обычных чатах.',
  },
  {
    id: 'browsers',
    title: 'Браузеры',
    columns: ['Firefox', 'Brave', 'Chrome', 'Safari'],
    rows: [
      {
        label: 'Блокировка трекеров по умолчанию',
        cells: [
          { text: 'Да', verdict: 'good' },
          { text: 'Да', verdict: 'good' },
          { text: 'Нет', verdict: 'bad' },
          { text: 'Да', verdict: 'good' },
        ],
      },
      {
        label: 'Сторонние cookie по умолчанию',
        cells: [
          { text: 'Изолированы по сайтам', verdict: 'good' },
          { text: 'Блокируются', verdict: 'good' },
          { text: 'Разрешены', verdict: 'bad' },
          { text: 'Блокируются', verdict: 'good' },
        ],
      },
      {
        label: 'Встроенная блокировка рекламы',
        cells: [
          { text: 'Нет, нужно расширение', verdict: 'mixed' },
          { text: 'Да', verdict: 'good' },
          { text: 'Нет', verdict: 'bad' },
          { text: 'Нет, нужно расширение', verdict: 'mixed' },
        ],
      },
      {
        label: 'Открытый исходный код',
        cells: [
          { text: 'Да', verdict: 'good' },
          { text: 'Да', verdict: 'good' },
          { text: 'Нет (открыт только движок Chromium)', verdict: 'mixed' },
          { text: 'Нет (открыт только движок WebKit)', verdict: 'mixed' },
        ],
      },
    ],
    advice:
      'Firefox или Brave защищают от слежки сразу после установки. Если пользуетесь Chrome, вручную заблокируйте сторонние cookie и поставьте uBlock Origin Lite — инструкция в разделе «Пошаговые инструкции → Браузер».',
  },
  {
    id: 'search',
    title: 'Поисковики',
    columns: ['DuckDuckGo', 'Google'],
    rows: [
      {
        label: 'Персонализация по истории поиска',
        cells: [
          { text: 'Нет (по заявлению компании)', verdict: 'good' },
          { text: 'Да, если вы вошли в аккаунт', verdict: 'bad' },
        ],
      },
      {
        label: 'Можно удалить и ограничить историю',
        cells: [
          { text: 'История не ведётся', verdict: 'good' },
          { text: 'Да, в «Моих действиях», в том числе автоудаление', verdict: 'mixed' },
        ],
      },
      {
        label: 'Качество результатов на русском и казахском',
        cells: [
          { text: 'Хуже для местных запросов', verdict: 'mixed' },
          { text: 'Хорошее', verdict: 'good' },
        ],
      },
    ],
    advice:
      'Компромисс: для обычных запросов — DuckDuckGo, для сложных местных — Google в отдельном профиле браузера без входа в аккаунт или с автоудалением истории через 3 месяца.',
  },
];

const VERDICT_CLASS: Record<Verdict, string> = {
  good: 'text-[var(--accent-green)]',
  mixed: 'text-[var(--accent-amber)]',
  bad: 'text-[var(--accent-red)]',
};

const VERDICT_MARK: Record<Verdict, string> = { good: '●', mixed: '◐', bad: '○' };

export function PrivacyComparisonTool() {
  const { tx } = useLocalText();
  const [tableId, setTableId] = useState(TABLES[0].id);
  const table = TABLES.find((item) => item.id === tableId) ?? TABLES[0];

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <RussianOnlyNote />
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={tx('Категория', 'Category')}
        >
          {TABLES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === table.id}
              onClick={() => setTableId(item.id)}
              className={`min-h-10 cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold ${
                item.id === table.id
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                  : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <caption className="sr-only">{table.title}</caption>
            <thead>
              <tr className="border-b border-[var(--border-strong)]">
                <th
                  scope="col"
                  className="py-2 pr-3 text-xs font-semibold text-[var(--text-muted)]"
                >
                  {tx('Свойство', 'Property')}
                </th>
                {table.columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="px-3 py-2 text-sm font-bold text-[var(--text-primary)]"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr
                  key={row.label}
                  className="border-b border-[var(--border-subtle)] align-top"
                >
                  <th
                    scope="row"
                    className="py-3 pr-3 text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {row.label}
                  </th>
                  {row.cells.map((cell, index) => (
                    <td
                      key={`${row.label}-${table.columns[index]}`}
                      className="px-3 py-3 text-xs text-[var(--text-primary)]"
                    >
                      <span
                        className={`mr-1.5 ${VERDICT_CLASS[cell.verdict]}`}
                        aria-hidden="true"
                      >
                        {VERDICT_MARK[cell.verdict]}
                      </span>
                      {cell.text}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p
          className={`${cardClass} text-sm leading-relaxed text-[var(--text-secondary)]`}
        >
          <strong className="text-[var(--text-primary)]">
            {tx('Что выбрать: ', 'Recommendation: ')}
          </strong>
          {table.advice}
        </p>
        <p className="text-xs text-[var(--text-muted)]">
          {tx(
            '● — хорошо для приватности, ◐ — частично, ○ — слабо. Сравниваются настройки по умолчанию; многое можно улучшить вручную.',
            '● good for privacy, ◐ partial, ○ weak. Default settings are compared; much can be improved manually.',
          )}
        </p>
      </div>
    </HudPanel>
  );
}
