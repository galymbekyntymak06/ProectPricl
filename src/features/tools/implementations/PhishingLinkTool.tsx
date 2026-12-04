import { useId, useMemo, useState } from 'react';
import { HudPanel } from '@/components/ui';
import {
  VerdictBanner,
  cardClass,
  inputClass,
  labelClass,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import { analyzeLink, type LinkFinding, type LinkFindingId } from '@/utils/phishingLink';

type Tx = (ru: string, en: string) => string;

function describeFinding(finding: LinkFinding, tx: Tx): { title: string; body: string } {
  const detail = finding.detail ?? '';
  const map: Record<LinkFindingId, { title: string; body: string }> = {
    dangerousScheme: {
      title: tx(
        'Ссылка запускает код, а не открывает сайт',
        'The link runs code instead of opening a site',
      ),
      body: tx(
        'Схемы javascript:, data: и file: используются для атак. Не открывайте.',
        'javascript:, data: and file: schemes are used in attacks. Do not open it.',
      ),
    },
    noHttps: {
      title: tx(
        'Нет шифрования (http вместо https)',
        'No encryption (http instead of https)',
      ),
      body: tx(
        'Банки и госсервисы всегда работают по https. Вводить здесь пароли и данные карты нельзя.',
        'Banks and government services always use https. Never enter passwords or card data here.',
      ),
    },
    ipHost: {
      title: tx(
        'Вместо названия сайта — IP-адрес',
        'An IP address instead of a site name',
      ),
      body: tx(
        'Настоящие сервисы не просят заходить по цифровому адресу. Это частый признак фишинга.',
        'Real services never ask you to visit a numeric address. A common phishing sign.',
      ),
    },
    punycode: {
      title: tx(
        'В адресе спрятаны буквы другого алфавита',
        'The address hides letters from another alphabet',
      ),
      body: tx(
        'Домен записан в пуникоде (xn--). Так подделывают известные адреса похожими символами.',
        'The domain is in punycode (xn--), a trick to imitate known addresses with look-alike characters.',
      ),
    },
    mixedScripts: {
      title: tx('Кириллица и латиница вперемешку', 'Cyrillic and Latin letters mixed'),
      body: tx(
        'Например, «kаspi.kz» с русской «а» выглядит как настоящий, но ведёт на чужой сайт.',
        'For example “kаspi.kz” with a Cyrillic “а” looks real but leads elsewhere.',
      ),
    },
    atSign: {
      title: tx('Символ @ подменяет реальный адрес', 'The @ sign hides the real address'),
      body: tx(
        'Всё, что стоит до @, браузер игнорирует. Реальный сайт — после знака @.',
        'Browsers ignore everything before @. The real site is the part after it.',
      ),
    },
    shortener: {
      title: tx('Сокращённая ссылка', 'Shortened link'),
      body: tx(
        'Куда она ведёт, не видно. Не открывайте такие ссылки из SMS и сообщений незнакомцев.',
        'You cannot see the destination. Do not open these from SMS or strangers.',
      ),
    },
    brandImpersonation: {
      title: tx(
        'Название бренда в чужом домене',
        'Brand name inside someone else’s domain',
      ),
      body: tx(
        `Официальный адрес: ${detail}. Сайты вида «бренд-бонус.top» или «бренд.kz.онлайн» принадлежат мошенникам.`,
        `The official address is ${detail}. Sites like “brand-bonus.top” belong to scammers.`,
      ),
    },
    brandInPath: {
      title: tx('Название бренда в пути ссылки', 'Brand name in the link path'),
      body: tx(
        `Само название в конце адреса ничего не значит. Официальный сайт: ${detail}.`,
        `A brand name in the path means nothing. The official site is ${detail}.`,
      ),
    },
    lookalike: {
      title: tx(
        'Адрес похож на известный, но отличается',
        'The address resembles a known one',
      ),
      body: tx(
        `Очень похоже на ${detail}, но это другой домен (одна-две буквы отличаются).`,
        `Very similar to ${detail} but a different domain (1–2 letters differ).`,
      ),
    },
    suspiciousTld: {
      title: tx(
        `Подозрительная доменная зона ${detail}`,
        `Suspicious domain zone ${detail}`,
      ),
      body: tx(
        'Дешёвые зоны часто используют для одноразовых фишинговых сайтов.',
        'Cheap zones are often used for throwaway phishing sites.',
      ),
    },
    manySubdomains: {
      title: tx('Слишком много поддоменов', 'Too many subdomains'),
      body: tx(
        'Длинная цепочка поддоменов маскирует настоящий адрес. Смотрите на последние две части.',
        'A long chain of subdomains hides the real address. Look at the last two parts.',
      ),
    },
    manyHyphens: {
      title: tx('Много дефисов в названии', 'Many hyphens in the name'),
      body: tx(
        'Адреса вроде «secure-login-bank-kz» типичны для подделок.',
        'Names like “secure-login-bank-kz” are typical of fakes.',
      ),
    },
    sensitiveWords: {
      title: tx(
        `Слово-приманка в адресе: «${detail}»`,
        `Bait word in the address: “${detail}”`,
      ),
      body: tx(
        'Слова «вход», «подтвердить», «бонус», «выплата» в адресе неизвестного сайта — повод насторожиться.',
        'Words like login, verify, bonus or payout on an unknown site are a warning sign.',
      ),
    },
    customPort: {
      title: tx(`Нестандартный порт :${detail}`, `Non-standard port :${detail}`),
      body: tx(
        'Обычные сайты не указывают порт в адресе.',
        'Regular websites do not show a port in the address.',
      ),
    },
    longUrl: {
      title: tx('Очень длинная ссылка', 'Very long link'),
      body: tx(
        'Длина сама по себе не опасна, но может скрывать подмену.',
        'Length alone is not dangerous but may hide tricks.',
      ),
    },
    officialDomain: {
      title: tx(
        `Это официальный домен ${detail}`,
        `This is the official domain ${detail}`,
      ),
      body: tx(
        'Адрес совпадает со списком известных сервисов. Всё равно не сообщайте коды из SMS.',
        'The address matches our list of known services. Still never share SMS codes.',
      ),
    },
  };
  return map[finding.id];
}

const EXAMPLES = [
  'https://kaspi.kz',
  'http://kaspi-bonus.top/login',
  'kаspi.kz',
  'https://egov.kz@193.4.2.1/ecp',
];

export function PhishingLinkTool() {
  const { tx } = useLocalText();
  const inputId = useId();
  const [value, setValue] = useState('');
  const analysis = useMemo(() => analyzeLink(value), [value]);

  const verdict =
    analysis.level === 'danger'
      ? {
          tone: 'danger' as const,
          title: tx('Высокий риск: похоже на фишинг', 'High risk: looks like phishing'),
        }
      : analysis.level === 'caution'
        ? {
            tone: 'caution' as const,
            title: tx('Есть подозрительные признаки', 'Some suspicious signs'),
          }
        : {
            tone: 'safe' as const,
            title: tx(
              'Явных признаков подделки не найдено',
              'No obvious signs of forgery',
            ),
          };

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <div>
          <label htmlFor={inputId} className={labelClass}>
            {tx(
              'Вставьте ссылку из SMS, письма или мессенджера',
              'Paste a link from an SMS, email or messenger',
            )}
          </label>
          <input
            id={inputId}
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="https://…"
            className={`${inputClass} mt-2 font-mono`}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>{tx('Примеры:', 'Examples:')}</span>
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setValue(example)}
                className="cursor-pointer rounded-md border border-[var(--border-subtle)] px-2 py-1 font-mono hover:border-[var(--accent-cyan)]"
              >
                {example}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {tx(
              'Ссылка не открывается и никуда не отправляется — анализ идёт только по тексту адреса.',
              'The link is not opened or sent anywhere — only the address text is analysed.',
            )}
          </p>
        </div>

        {analysis.level === 'invalid' && value.trim() ? (
          <VerdictBanner
            tone="neutral"
            title={tx(
              'Не похоже на адрес сайта',
              'This does not look like a web address',
            )}
          />
        ) : null}

        {analysis.level !== 'invalid' ? (
          <div className="space-y-4">
            <VerdictBanner
              tone={verdict.tone}
              title={`${verdict.title} · ${analysis.score}/100`}
            >
              {analysis.hostname ? (
                <span>
                  {tx('Настоящий адрес сайта:', 'Actual site:')}{' '}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {analysis.registrableDomain}
                  </strong>
                  {analysis.hostname !== analysis.registrableDomain ? (
                    <span className="font-mono"> ({analysis.hostname})</span>
                  ) : null}
                </span>
              ) : null}
            </VerdictBanner>

            {analysis.findings.length > 0 ? (
              <ul className="space-y-2">
                {analysis.findings.map((finding) => {
                  const text = describeFinding(finding, tx);
                  return (
                    <li key={finding.id} className={cardClass}>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {text.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {text.body}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            <div
              className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
            >
              <p className="font-semibold text-[var(--text-primary)]">
                {tx('Что делать дальше', 'What to do next')}
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  {tx(
                    'Не переходите по ссылке из SMS «от банка» — откройте приложение банка вручную.',
                    'Do not follow links from “bank” SMS — open the bank app yourself.',
                  )}
                </li>
                <li>
                  {tx(
                    'Проверить сайт и сообщить о мошенниках можно на antifraud.kz (Антифрод-центр Нацбанка).',
                    'You can check sites and report fraud on antifraud.kz (National Bank Antifraud Centre).',
                  )}
                </li>
                <li>
                  {tx(
                    'Фишинговый сайт можно сообщить в KZ-CERT: 1400 (круглосуточно) или t.me/kzcert.',
                    'Report phishing sites to KZ-CERT: 1400 (24/7) or t.me/kzcert.',
                  )}
                </li>
              </ul>
            </div>
          </div>
        ) : null}

        <p className="text-xs text-[var(--text-muted)]">
          {tx(
            'Проверка эвристическая: «зелёный» результат не гарантирует безопасность, а лишь означает, что типичных уловок не найдено.',
            'This is a heuristic check: a “green” result does not guarantee safety, it only means no typical tricks were found.',
          )}
        </p>
      </div>
    </HudPanel>
  );
}
