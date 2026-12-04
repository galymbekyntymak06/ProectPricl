import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useLocalText } from '@/features/tools/lib/useLocalText';

/** Общие элементы интерфейса для практических инструментов */

export const inputClass =
  'w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none';

export const labelClass = 'block text-xs font-semibold text-[var(--text-secondary)]';

export const cardClass =
  'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4';

export type VerdictTone = 'safe' | 'caution' | 'danger' | 'neutral';

const VERDICT_STYLES: Record<VerdictTone, string> = {
  safe: 'border-[var(--accent-green-border)] bg-[var(--accent-green-soft)] text-[var(--accent-green)]',
  caution:
    'border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
  danger:
    'border-[var(--accent-red-border)] bg-[var(--accent-red-soft)] text-[var(--accent-red)]',
  neutral:
    'border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] text-[var(--text-secondary)]',
};

function VerdictIcon({ tone }: { tone: VerdictTone }) {
  const cls = 'mt-0.5 h-5 w-5 shrink-0';
  if (tone === 'safe') return <ShieldCheck className={cls} aria-hidden="true" />;
  if (tone === 'caution') return <AlertTriangle className={cls} aria-hidden="true" />;
  if (tone === 'danger') return <ShieldAlert className={cls} aria-hidden="true" />;
  return <CheckCircle2 className={cls} aria-hidden="true" />;
}

export function VerdictBanner({
  tone,
  title,
  children,
}: {
  tone: VerdictTone;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 rounded-xl border p-4 ${VERDICT_STYLES[tone]}`}
    >
      <VerdictIcon tone={tone} />
      <div className="min-w-0">
        <p className="text-sm font-bold">{title}</p>
        {children ? (
          <div className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { tx } = useLocalText();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }, [text]);

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      disabled={!text}
      className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-glass-hover)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {copied ? (
        <Check className="h-4 w-4 text-[var(--accent-green)]" aria-hidden="true" />
      ) : (
        <Copy className="h-4 w-4" aria-hidden="true" />
      )}
      <span aria-live="polite">
        {copied ? tx('Скопировано', 'Copied') : (label ?? tx('Копировать', 'Copy'))}
      </span>
    </button>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-base font-bold text-[var(--text-primary)]">{children}</h2>;
}

export function CheckboxRow({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--text-secondary)]"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-cyan)]"
      />
      <span>{children}</span>
    </label>
  );
}

/**
 * Хранит набор отмеченных шагов в localStorage (только на этом устройстве).
 */
export function usePersistentChecks(storageKey: string) {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? (JSON.parse(raw) as unknown) : {};
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, boolean>)
        : {};
    } catch {
      return {};
    }
  });

  const persist = useCallback(
    (next: Record<string, boolean>) => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Приватный режим браузера может запрещать запись — работаем без сохранения
      }
    },
    [storageKey],
  );

  const toggle = useCallback(
    (id: string) => {
      setChecked((prev) => {
        const next = { ...prev, [id]: !prev[id] };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const reset = useCallback(() => {
    setChecked({});
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }, [storageKey]);

  return { checked, toggle, reset };
}

export interface StepItem {
  id: string;
  title: string;
  body?: string;
  /** Путь в настройках, показывается моноширинным шрифтом */
  path?: string;
  link?: { href: string; label: string };
}

/** Нумерованный список шагов с отметкой выполнения */
export function StepChecklist({
  steps,
  checked,
  onToggle,
}: {
  steps: readonly StepItem[];
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
}) {
  return (
    <ol className="space-y-3">
      {steps.map((step, index) => {
        const done = Boolean(checked[step.id]);
        return (
          <li
            key={step.id}
            className={`rounded-xl border p-4 transition-colors ${
              done
                ? 'border-[var(--accent-green-border)] bg-[var(--accent-green-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => onToggle(step.id)}
                aria-pressed={done}
                aria-label={`${index + 1}. ${step.title}`}
                className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                  done
                    ? 'border-[var(--accent-green)] bg-[var(--accent-green)] text-white'
                    : 'border-[var(--border-strong)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)]'
                }`}
              >
                {done ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
              </button>
              <div className="min-w-0 space-y-1.5">
                <p
                  className={`text-sm font-semibold text-[var(--text-primary)] ${done ? 'line-through opacity-75' : ''}`}
                >
                  {step.title}
                </p>
                {step.path ? (
                  <p className="font-mono text-xs break-words text-[var(--accent-cyan)]">
                    {step.path}
                  </p>
                ) : null}
                {step.body ? (
                  <p className="text-sm leading-relaxed whitespace-pre-line text-[var(--text-secondary)]">
                    {step.body}
                  </p>
                ) : null}
                {step.link ? (
                  <a
                    href={step.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-semibold text-[var(--accent-cyan)] underline underline-offset-2"
                  >
                    {step.link.label}
                  </a>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Подсказка для англоязычного интерфейса: справочный текст пока только на русском */
export function RussianOnlyNote() {
  const { isEn } = useLocalText();
  if (!isEn) return null;
  return (
    <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] px-3 py-2 text-xs text-[var(--text-muted)]">
      This reference section is currently available in Russian only.
    </p>
  );
}

export function downloadTextFile(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
