import { useId, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { CyberButton, HudPanel } from '@/components/ui';
import {
  CopyButton,
  VerdictBanner,
  cardClass,
  inputClass,
  labelClass,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import { decryptText, encryptText, TextCryptoError } from '@/utils/textCrypto';

type Mode = 'encrypt' | 'decrypt';

export function TextEncryptionTool() {
  const { tx } = useLocalText();
  const textId = useId();
  const passwordId = useId();
  const [mode, setMode] = useState<Mode>('encrypt');
  const [input, setInput] = useState('');
  const [password, setPassword] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setError(null);
    setOutput('');
    if (!input.trim() || !password) {
      setError(tx('Введите текст и пароль.', 'Enter the text and a password.'));
      return;
    }
    setBusy(true);
    try {
      setOutput(
        mode === 'encrypt'
          ? await encryptText(input, password)
          : await decryptText(input, password),
      );
    } catch (err) {
      if (err instanceof TextCryptoError && err.code === 'format') {
        setError(
          tx(
            'Это не зашифрованный этим инструментом текст (должен начинаться с PT1.).',
            'This is not text encrypted by this tool (it should start with PT1.).',
          ),
        );
      } else if (err instanceof TextCryptoError && err.code === 'decrypt') {
        setError(
          tx('Неверный пароль или текст повреждён.', 'Wrong password or corrupted text.'),
        );
      } else {
        setError(
          tx(
            'Браузер не поддерживает Web Crypto API.',
            'Your browser does not support the Web Crypto API.',
          ),
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setInput(next === 'decrypt' && output.startsWith('PT1.') ? output : '');
    setOutput('');
    setError(null);
  };

  const tabClass = (active: boolean) =>
    `min-h-10 cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
      active
        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
        : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)]'
    }`;

  return (
    <HudPanel padding="lg">
      <div className="space-y-5">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={tx('Режим', 'Mode')}
        >
          <button
            type="button"
            aria-pressed={mode === 'encrypt'}
            className={tabClass(mode === 'encrypt')}
            onClick={() => switchMode('encrypt')}
          >
            {tx('Зашифровать', 'Encrypt')}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'decrypt'}
            className={tabClass(mode === 'decrypt')}
            onClick={() => switchMode('decrypt')}
          >
            {tx('Расшифровать', 'Decrypt')}
          </button>
        </div>

        <div>
          <label htmlFor={textId} className={labelClass}>
            {mode === 'encrypt'
              ? tx(
                  'Текст: резервные коды 2FA, пароль от Wi-Fi, данные для близких',
                  'Text: 2FA backup codes, Wi-Fi password, notes for family',
                )
              : tx(
                  'Зашифрованный текст (начинается с PT1.)',
                  'Encrypted text (starts with PT1.)',
                )}
          </label>
          <textarea
            id={textId}
            rows={5}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className={`${inputClass} mt-2 resize-y ${mode === 'decrypt' ? 'font-mono' : ''}`}
          />
        </div>

        <div>
          <label htmlFor={passwordId} className={labelClass}>
            {tx(
              'Пароль (сообщите его получателю другим способом — не в том же чате)',
              'Password (share it with the recipient another way — not in the same chat)',
            )}
          </label>
          <input
            id={passwordId}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`${inputClass} mt-2`}
          />
        </div>

        <CyberButton
          onClick={() => void run()}
          disabled={busy}
          leftIcon={
            mode === 'encrypt' ? (
              <Lock className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Unlock className="h-4 w-4" aria-hidden="true" />
            )
          }
        >
          {busy
            ? tx('Вычисляю ключ…', 'Deriving key…')
            : mode === 'encrypt'
              ? tx('Зашифровать', 'Encrypt')
              : tx('Расшифровать', 'Decrypt')}
        </CyberButton>

        {error ? <VerdictBanner tone="danger" title={error} /> : null}

        {output ? (
          <div className="space-y-2">
            <p className={labelClass}>{tx('Результат', 'Result')}</p>
            <pre className="max-h-64 overflow-auto rounded-xl border border-[var(--accent-cyan-border)] bg-[var(--bg-canvas-elevated)] p-4 font-mono text-xs break-all whitespace-pre-wrap text-[var(--text-primary)]">
              {output}
            </pre>
            <CopyButton text={output} />
          </div>
        ) : null}

        <div
          className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {tx('Как это работает', 'How it works')}
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              {tx(
                'Ключ получается из пароля по PBKDF2-SHA-256 (600 000 итераций), текст шифруется AES-256-GCM.',
                'The key is derived with PBKDF2-SHA-256 (600,000 iterations); text is encrypted with AES-256-GCM.',
              )}
            </li>
            <li>
              {tx(
                'Всё происходит в браузере. Без пароля расшифровать текст нельзя — и восстановить пароль тоже нельзя.',
                'Everything happens in the browser. Without the password the text cannot be decrypted — and the password cannot be recovered.',
              )}
            </li>
            <li>
              {tx(
                'Для постоянной переписки удобнее мессенджер со сквозным шифрованием (например, Signal).',
                'For ongoing conversations an end-to-end encrypted messenger (e.g. Signal) is more convenient.',
              )}
            </li>
          </ul>
        </div>
      </div>
    </HudPanel>
  );
}
