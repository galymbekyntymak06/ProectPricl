import { useCallback, useId, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CyberButton, HudPanel } from '@/components/ui';
import {
  CheckboxRow,
  CopyButton,
  cardClass,
  labelClass,
} from '@/features/tools/components/ToolUi';
import { useLocalText } from '@/features/tools/lib/useLocalText';
import {
  DEFAULT_PASSPHRASE_OPTIONS,
  DEFAULT_PASSWORD_OPTIONS,
  generatePassphrase,
  generatePassword,
  type GeneratedSecret,
  type PassphraseOptions,
  type PasswordOptions,
} from '@/utils/secureRandom';

type Mode = 'passphrase' | 'password';

function strengthLabel(
  bits: number,
  tx: (ru: string, en: string) => string,
): { text: string; color: string } {
  if (bits >= 80)
    return { text: tx('Очень надёжный', 'Very strong'), color: 'var(--accent-green)' };
  if (bits >= 60) return { text: tx('Надёжный', 'Strong'), color: 'var(--accent-green)' };
  if (bits >= 45) return { text: tx('Средний', 'Fair'), color: 'var(--accent-amber)' };
  return { text: tx('Слабый', 'Weak'), color: 'var(--accent-red)' };
}

export function PasswordGeneratorTool() {
  const { tx } = useLocalText();
  const lengthId = useId();
  const wordsId = useId();
  const [mode, setMode] = useState<Mode>('passphrase');
  const [passwordOptions, setPasswordOptions] = useState<PasswordOptions>(
    DEFAULT_PASSWORD_OPTIONS,
  );
  const [passphraseOptions, setPassphraseOptions] = useState<PassphraseOptions>(
    DEFAULT_PASSPHRASE_OPTIONS,
  );
  const [secret, setSecret] = useState<GeneratedSecret>(() =>
    generatePassphrase(DEFAULT_PASSPHRASE_OPTIONS),
  );

  const regenerate = useCallback(
    (nextMode: Mode, pwd: PasswordOptions, phrase: PassphraseOptions) => {
      setSecret(
        nextMode === 'password' ? generatePassword(pwd) : generatePassphrase(phrase),
      );
    },
    [],
  );

  const updatePassword = (patch: Partial<PasswordOptions>) => {
    const next = { ...passwordOptions, ...patch };
    setPasswordOptions(next);
    regenerate('password', next, passphraseOptions);
  };

  const updatePassphrase = (patch: Partial<PassphraseOptions>) => {
    const next = { ...passphraseOptions, ...patch };
    setPassphraseOptions(next);
    regenerate('passphrase', passwordOptions, next);
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    regenerate(next, passwordOptions, passphraseOptions);
  };

  const strength = strengthLabel(secret.entropyBits, tx);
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
          aria-label={tx('Тип пароля', 'Password type')}
        >
          <button
            type="button"
            aria-pressed={mode === 'passphrase'}
            className={tabClass(mode === 'passphrase')}
            onClick={() => switchMode('passphrase')}
          >
            {tx('Парольная фраза (легко запомнить)', 'Passphrase (easy to remember)')}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'password'}
            className={tabClass(mode === 'password')}
            onClick={() => switchMode('password')}
          >
            {tx('Случайный пароль (для менеджера)', 'Random password (for a manager)')}
          </button>
        </div>

        <div className="rounded-xl border border-[var(--accent-cyan-border)] bg-[var(--bg-canvas-elevated)] p-4">
          <p
            className="font-mono text-lg break-all text-[var(--text-primary)] sm:text-xl"
            aria-live="polite"
          >
            {secret.value}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CopyButton text={secret.value} />
            <CyberButton
              variant="secondary"
              size="sm"
              onClick={() => regenerate(mode, passwordOptions, passphraseOptions)}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              {tx('Сгенерировать ещё', 'Generate another')}
            </CyberButton>
            <span className="text-xs font-semibold" style={{ color: strength.color }}>
              {strength.text} · ≈{secret.entropyBits}{' '}
              {tx('бит энтропии', 'bits of entropy')}
            </span>
          </div>
        </div>

        {mode === 'password' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={lengthId} className={labelClass}>
                {tx('Длина', 'Length')}: {passwordOptions.length}
              </label>
              <input
                id={lengthId}
                type="range"
                min={8}
                max={64}
                value={passwordOptions.length}
                onChange={(event) =>
                  updatePassword({ length: Number(event.target.value) })
                }
                className="mt-2 w-full accent-[var(--accent-cyan)]"
              />
            </div>
            <div className="space-y-2">
              <CheckboxRow
                checked={passwordOptions.lowercase}
                onChange={(v) => updatePassword({ lowercase: v })}
              >
                {tx('Строчные буквы (a–z)', 'Lowercase (a–z)')}
              </CheckboxRow>
              <CheckboxRow
                checked={passwordOptions.uppercase}
                onChange={(v) => updatePassword({ uppercase: v })}
              >
                {tx('Заглавные буквы (A–Z)', 'Uppercase (A–Z)')}
              </CheckboxRow>
              <CheckboxRow
                checked={passwordOptions.digits}
                onChange={(v) => updatePassword({ digits: v })}
              >
                {tx('Цифры', 'Digits')}
              </CheckboxRow>
              <CheckboxRow
                checked={passwordOptions.symbols}
                onChange={(v) => updatePassword({ symbols: v })}
              >
                {tx('Символы !@#…', 'Symbols !@#…')}
              </CheckboxRow>
              <CheckboxRow
                checked={passwordOptions.excludeAmbiguous}
                onChange={(v) => updatePassword({ excludeAmbiguous: v })}
              >
                {tx(
                  'Без похожих символов (0/O, 1/l/I)',
                  'No look-alike characters (0/O, 1/l/I)',
                )}
              </CheckboxRow>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={wordsId} className={labelClass}>
                {tx('Количество слов', 'Number of words')}: {passphraseOptions.words}
              </label>
              <input
                id={wordsId}
                type="range"
                min={4}
                max={10}
                value={passphraseOptions.words}
                onChange={(event) =>
                  updatePassphrase({ words: Number(event.target.value) })
                }
                className="mt-2 w-full accent-[var(--accent-cyan)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {tx(
                  'Рекомендуем 6 слов и больше для главной почты и менеджера паролей.',
                  'We recommend 6+ words for your main email and password manager.',
                )}
              </p>
            </div>
            <div className="space-y-2">
              <CheckboxRow
                checked={passphraseOptions.capitalize}
                onChange={(v) => updatePassphrase({ capitalize: v })}
              >
                {tx('С заглавной буквы', 'Capitalize words')}
              </CheckboxRow>
              <CheckboxRow
                checked={passphraseOptions.addNumber}
                onChange={(v) => updatePassphrase({ addNumber: v })}
              >
                {tx('Добавить число', 'Add a number')}
              </CheckboxRow>
              <CheckboxRow
                checked={passphraseOptions.separator === '-'}
                onChange={(v) => updatePassphrase({ separator: v ? '-' : ' ' })}
              >
                {tx(
                  'Разделять дефисом (иначе пробелом)',
                  'Separate with hyphens (otherwise spaces)',
                )}
              </CheckboxRow>
            </div>
          </div>
        )}

        <div
          className={`${cardClass} text-xs leading-relaxed text-[var(--text-secondary)]`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {tx('Как пользоваться правильно', 'How to use it right')}
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              {tx(
                'Один пароль — один сайт. Утечка с одного сервиса не должна открывать остальные.',
                'One password per site. A leak at one service must not unlock the others.',
              )}
            </li>
            <li>
              {tx(
                'Запоминать нужно только 1–2 фразы: от почты и менеджера паролей. Остальное храните в менеджере (встроенный в браузер/телефон, Bitwarden, KeePassXC).',
                'Memorise only 1–2 passphrases: email and password manager. Keep the rest in a manager (built-in, Bitwarden, KeePassXC).',
              )}
            </li>
            <li>
              {tx(
                'Пароль генерируется через Web Crypto API прямо на вашем устройстве и нигде не сохраняется.',
                'Passwords are generated with the Web Crypto API on your device and never stored.',
              )}
            </li>
          </ul>
        </div>
      </div>
    </HudPanel>
  );
}
