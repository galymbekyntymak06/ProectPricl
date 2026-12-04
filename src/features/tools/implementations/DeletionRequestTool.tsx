import { useId, useMemo, useState } from 'react';
import { Download, Mail } from 'lucide-react';
import { HudPanel } from '@/components/ui';
import {
  CopyButton,
  cardClass,
  downloadTextFile,
  inputClass,
  labelClass,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import {
  buildDeletionRequest,
  type DeletionJurisdiction,
  type DeletionRequestType,
} from '@/utils/deletionRequest';

function todayString(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${now.getFullYear()}`;
}

export function DeletionRequestTool() {
  const { tx } = useLocalText();
  const ids = {
    jurisdiction: useId(),
    type: useId(),
    name: useId(),
    contact: useId(),
    org: useId(),
    orgEmail: useId(),
    account: useId(),
    details: useId(),
  };
  const [jurisdiction, setJurisdiction] = useState<DeletionJurisdiction>('kz');
  const [requestType, setRequestType] = useState<DeletionRequestType>('delete');
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [organization, setOrganization] = useState('');
  const [orgEmail, setOrgEmail] = useState('');
  const [accountInfo, setAccountInfo] = useState('');
  const [details, setDetails] = useState('');

  const letter = useMemo(
    () =>
      buildDeletionRequest({
        jurisdiction,
        requestType,
        fullName,
        contact,
        organization,
        accountInfo,
        details,
        date: todayString(),
      }),
    [jurisdiction, requestType, fullName, contact, organization, accountInfo, details],
  );

  const mailto = orgEmail.trim()
    ? `mailto:${encodeURIComponent(orgEmail.trim())}?subject=${encodeURIComponent(letter.subject)}&body=${encodeURIComponent(letter.body)}`
    : null;

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.jurisdiction} className={labelClass}>
              {tx('Где зарегистрирована компания', 'Where the company operates')}
            </label>
            <select
              id={ids.jurisdiction}
              value={jurisdiction}
              onChange={(event) =>
                setJurisdiction(event.target.value as DeletionJurisdiction)
              }
              className={`${inputClass} mt-2`}
            >
              <option value="kz">
                {tx('Казахстан — Закон № 94-V', 'Kazakhstan — Law No. 94-V')}
              </option>
              <option value="ru">
                {tx('Россия — 152-ФЗ', 'Russia — Federal Law 152-FZ')}
              </option>
              <option value="eu">
                {tx('Евросоюз — GDPR (письмо на английском)', 'European Union — GDPR')}
              </option>
            </select>
          </div>
          <div>
            <label htmlFor={ids.type} className={labelClass}>
              {tx('Что нужно', 'What you need')}
            </label>
            <select
              id={ids.type}
              value={requestType}
              onChange={(event) =>
                setRequestType(event.target.value as DeletionRequestType)
              }
              className={`${inputClass} mt-2`}
            >
              <option value="delete">{tx('Удалить мои данные', 'Delete my data')}</option>
              <option value="access">
                {tx(
                  'Узнать, какие данные обо мне хранятся',
                  'Find out what data they hold',
                )}
              </option>
              <option value="withdraw">
                {tx(
                  'Отозвать согласие (остановить рассылки и звонки)',
                  'Withdraw consent (stop marketing)',
                )}
              </option>
            </select>
          </div>
          <div>
            <label htmlFor={ids.name} className={labelClass}>
              {tx('Ваше ФИО', 'Your full name')}
            </label>
            <input
              id={ids.name}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`${inputClass} mt-2`}
              autoComplete="name"
            />
          </div>
          <div>
            <label htmlFor={ids.contact} className={labelClass}>
              {tx('E-mail или телефон для ответа', 'Email or phone for the reply')}
            </label>
            <input
              id={ids.contact}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className={`${inputClass} mt-2`}
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor={ids.org} className={labelClass}>
              {tx('Компания (например, ТОО «…», сайт, МФО)', 'Company (name, website)')}
            </label>
            <input
              id={ids.org}
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className={`${inputClass} mt-2`}
            />
          </div>
          <div>
            <label htmlFor={ids.orgEmail} className={labelClass}>
              {tx('E-mail компании (необязательно)', 'Company email (optional)')}
            </label>
            <input
              id={ids.orgEmail}
              type="email"
              value={orgEmail}
              onChange={(e) => setOrgEmail(e.target.value)}
              className={`${inputClass} mt-2`}
              placeholder="privacy@…"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={ids.account} className={labelClass}>
              {tx(
                'Как компания может вас найти: логин, номер телефона, e-mail в их сервисе',
                'How they can identify you: login, phone, email used with them',
              )}
            </label>
            <input
              id={ids.account}
              value={accountInfo}
              onChange={(e) => setAccountInfo(e.target.value)}
              className={`${inputClass} mt-2`}
            />
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {tx(
                'Не указывайте ИИН и номер удостоверения, если компания их не запрашивает.',
                'Do not include national ID numbers unless the company asks.',
              )}
            </p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={ids.details} className={labelClass}>
              {tx('Дополнительно (необязательно)', 'Additional details (optional)')}
            </label>
            <textarea
              id={ids.details}
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={tx(
                'Например: звонят по чужому долгу, хотя я не давал(а) согласия',
                'E.g. they call me about someone else’s debt',
              )}
              className={`${inputClass} mt-2 resize-y`}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className={labelClass}>{tx('Готовый текст', 'Ready-to-send text')}</p>
          <pre className="max-h-96 overflow-auto rounded-xl border border-[var(--accent-cyan-border)] bg-[var(--bg-canvas-elevated)] p-4 text-xs leading-relaxed whitespace-pre-wrap text-[var(--text-primary)]">
            {letter.body}
          </pre>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={`${letter.subject}\n\n${letter.body}`} />
            <button
              type="button"
              onClick={() =>
                downloadTextFile('zapros-personalnye-dannye.txt', letter.body)
              }
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-glass-hover)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {tx('Скачать .txt', 'Download .txt')}
            </button>
            {mailto ? (
              <a
                href={mailto}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 py-2 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-bg-hover)]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {tx('Открыть в почте', 'Open in email app')}
              </a>
            ) : null}
          </div>
        </div>

        <div
          className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {tx('Советы', 'Tips')}
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              {tx(
                'Адрес для обращений обычно указан в «Политике конфиденциальности» компании. Отправляйте так, чтобы осталось подтверждение: e-mail, eOtinish или заказное письмо.',
                'The contact address is usually in the company’s privacy policy. Send it in a way that leaves proof.',
              )}
            </li>
            <li>
              {tx(
                'Компания может отказать удалить данные, которые обязана хранить по закону (например, сведения о действующем кредите), но должна объяснить причину.',
                'A company may refuse to delete data it must keep by law (e.g. an active loan), but must explain why.',
              )}
            </li>
            <li>
              {tx(
                'Нет ответа или незаконный отказ в Казахстане — жалоба в Комитет по информационной безопасности через eOtinish.',
                'No reply or unlawful refusal in Kazakhstan — complain to the Information Security Committee via eOtinish.',
              )}
            </li>
            <li>
              {tx(
                'Это шаблон, а не юридическая консультация. В сложных случаях обратитесь к юристу.',
                'This is a template, not legal advice. For complex cases, consult a lawyer.',
              )}
            </li>
          </ul>
        </div>
      </div>
    </HudPanel>
  );
}
