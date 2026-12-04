import { useId, useRef, useState } from 'react';
import { Eye, EyeOff, Search } from 'lucide-react';
import { CyberButton, HudPanel } from '@/components/ui';
import {
  CheckboxRow,
  VerdictBanner,
  cardClass,
  inputClass,
  labelClass,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import { checkPasswordPwned } from '@/utils/pwnedPasswords';

type CheckState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'done'; count: number; prefix: string }
  | { kind: 'error' };

export function PwnedCheckTool() {
  const { tx } = useLocalText();
  const passwordId = useId();
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<CheckState>({ kind: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

  const run = async () => {
    if (!password || !consent) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ kind: 'loading' });
    try {
      const result = await checkPasswordPwned(password, fetch, controller.signal);
      setState({ kind: 'done', count: result.count, prefix: result.hashPrefix });
    } catch {
      if (!controller.signal.aborted) setState({ kind: 'error' });
    }
  };

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <div
          className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {tx('Что именно уйдёт в интернет', 'What exactly is sent')}
          </p>
          <p className="mt-1">
            {tx(
              'Пароль превращается в SHA-1-хеш прямо в браузере. На сервис Have I Been Pwned (api.pwnedpasswords.com) отправляются только первые 5 символов хеша. Сервис возвращает сотни похожих хешей, а сравнение происходит у вас. Ни пароль, ни полный хеш никто не видит (метод k-анонимности).',
              'Your password is hashed with SHA-1 in the browser. Only the first 5 characters of the hash are sent to Have I Been Pwned (api.pwnedpasswords.com). It returns hundreds of similar hashes and the comparison happens locally. Nobody sees the password or the full hash (k-anonymity).',
            )}
          </p>
        </div>

        <div>
          <label htmlFor={passwordId} className={labelClass}>
            {tx('Пароль для проверки', 'Password to check')}
          </label>
          <div className="relative mt-2">
            <input
              id={passwordId}
              type={visible ? 'text' : 'password'}
              autoComplete="off"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setState({ kind: 'idle' });
              }}
              className={`${inputClass} pr-12 font-mono`}
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={
                visible
                  ? tx('Скрыть пароль', 'Hide password')
                  : tx('Показать пароль', 'Show password')
              }
              className="absolute top-1/2 right-2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)]"
            >
              {visible ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <CheckboxRow checked={consent} onChange={setConsent}>
          {tx(
            'Согласен(на) отправить 5 символов хеша на api.pwnedpasswords.com для проверки.',
            'I agree to send 5 hash characters to api.pwnedpasswords.com for the check.',
          )}
        </CheckboxRow>

        <CyberButton
          onClick={() => void run()}
          disabled={!password || !consent || state.kind === 'loading'}
          leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
        >
          {state.kind === 'loading'
            ? tx('Проверяю…', 'Checking…')
            : tx('Проверить по базе утечек', 'Check against breaches')}
        </CyberButton>

        {state.kind === 'done' && state.count > 0 ? (
          <VerdictBanner
            tone="danger"
            title={tx(
              `Этот пароль найден в утечках ${state.count.toLocaleString('ru-RU')} раз`,
              `This password appeared in breaches ${state.count.toLocaleString('en-US')} times`,
            )}
          >
            {tx(
              'Им пользоваться нельзя: мошенники перебирают такие пароли автоматически. Замените его везде, где он стоит, и включите двухфакторную защиту.',
              'Do not use it: attackers try such passwords automatically. Replace it everywhere and turn on two-factor authentication.',
            )}
          </VerdictBanner>
        ) : null}
        {state.kind === 'done' && state.count === 0 ? (
          <VerdictBanner
            tone="safe"
            title={tx('В известных утечках не найден', 'Not found in known breaches')}
          >
            {tx(
              `Отправленный префикс хеша: ${state.prefix}. Это хороший знак, но пароль всё равно должен быть длинным и уникальным для каждого сайта.`,
              `Hash prefix sent: ${state.prefix}. Good sign, but the password must still be long and unique per site.`,
            )}
          </VerdictBanner>
        ) : null}
        {state.kind === 'error' ? (
          <VerdictBanner
            tone="caution"
            title={tx('Сервис недоступен', 'Service unavailable')}
          >
            {tx(
              'Проверьте подключение к интернету и попробуйте позже.',
              'Check your connection and try again later.',
            )}
          </VerdictBanner>
        ) : null}

        <div
          className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {tx('А утекла ли моя почта?', 'Has my email leaked?')}
          </p>
          <p className="mt-1">
            {tx(
              'Проверить адрес почты можно на haveibeenpwned.com. Встроенные менеджеры паролей (Google, Apple, Firefox) также сами предупреждают об утёкших паролях — включите эту функцию.',
              'Check your email address on haveibeenpwned.com. Built-in password managers (Google, Apple, Firefox) also warn about leaked passwords — turn that feature on.',
            )}
          </p>
        </div>
      </div>
    </HudPanel>
  );
}
