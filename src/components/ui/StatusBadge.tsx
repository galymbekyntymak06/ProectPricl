import type { HTMLAttributes, ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Sparkles } from 'lucide-react';

export type StatusTone = 'cyan' | 'green' | 'amber' | 'red' | 'violet' | 'neutral';

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: StatusTone;
  icon?: ReactNode;
  children: ReactNode;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  cyan: 'border-[var(--accent-cyan-border)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]',
  green:
    'border-[var(--accent-green-border)] bg-[var(--accent-green-soft)] text-[var(--accent-green)]',
  amber:
    'border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
  red: 'border-[var(--accent-red-border)] bg-[var(--accent-red-soft)] text-[var(--accent-red)]',
  violet:
    'border-[var(--accent-violet-border)] bg-[var(--accent-violet-soft)] text-[var(--accent-violet)]',
  neutral:
    'border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] text-[var(--text-secondary)]',
};

function getDefaultIcon(tone: StatusTone): ReactNode {
  switch (tone) {
    case 'green':
      return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'amber':
      return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'red':
      return <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'violet':
      return <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'cyan':
    case 'neutral':
    default:
      return <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

/**
 * Семантический статус-индикатор: всегда передаёт состояние сочетанием
 * цвета, иконки и текста (без опоры только на цвет).
 */
export function StatusBadge({
  tone = 'neutral',
  icon,
  children,
  className = '',
  ...rest
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border px-[var(--space-2)] py-[var(--space-1)] text-[length:var(--font-size-xs)] font-medium whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`.trim()}
      {...rest}
    >
      {icon ?? getDefaultIcon(tone)}
      <span>{children}</span>
    </span>
  );
}
