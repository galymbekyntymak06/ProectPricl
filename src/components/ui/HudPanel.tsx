import type { HTMLAttributes, ReactNode } from 'react';

export type HudAccent = 'cyan' | 'violet' | 'green' | 'amber' | 'red' | 'neutral';

export interface HudPanelProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  accent?: HudAccent;
  as?: 'div' | 'section' | 'article' | 'aside';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  corners?: boolean;
}

const ACCENT_STYLES: Record<HudAccent, { border: string; bracket: string }> = {
  cyan: {
    border: 'border-[var(--accent-cyan-border)]',
    bracket: 'text-[var(--accent-cyan)]',
  },
  violet: {
    border: 'border-[var(--accent-violet-border)]',
    bracket: 'text-[var(--accent-violet)]',
  },
  green: {
    border: 'border-[var(--accent-green-border)]',
    bracket: 'text-[var(--accent-green)]',
  },
  amber: {
    border: 'border-[var(--accent-amber-border)]',
    bracket: 'text-[var(--accent-amber)]',
  },
  red: {
    border: 'border-[var(--accent-red-border)]',
    bracket: 'text-[var(--accent-red)]',
  },
  neutral: {
    border: 'border-[var(--border-subtle)]',
    bracket: 'text-[var(--border-strong)]',
  },
};

const PADDING_CLASSES: Record<NonNullable<HudPanelProps['padding']>, string> = {
  none: '',
  sm: 'p-[var(--space-4)]',
  md: 'p-[var(--space-6)]',
  lg: 'p-[var(--space-8)]',
};

/**
 * Glassmorphic HUD-панель с тонкой неоновой рамкой и архитектурными угловыми скобками.
 * Использует единый уровень возвышения и токены дизайн-системы.
 */
export function HudPanel({
  children,
  accent = 'neutral',
  as: Tag = 'div',
  padding = 'md',
  interactive = false,
  corners = true,
  className = '',
  ...rest
}: HudPanelProps) {
  const accentStyle = ACCENT_STYLES[accent];
  const interactiveClasses = interactive
    ? 'transition-[transform,border-color,background-color] duration-[var(--duration-base)] ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:bg-[var(--bg-glass-hover)]'
    : '';

  return (
    <Tag
      className={`hud-panel relative rounded-[var(--radius-lg)] ${accentStyle.border} ${PADDING_CLASSES[padding]} ${interactiveClasses} ${className}`.trim()}
      {...rest}
    >
      {corners ? (
        <>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 rounded-tl-[var(--radius-lg)] border-t-2 border-l-2 border-current ${accentStyle.bracket}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 rounded-tr-[var(--radius-lg)] border-t-2 border-r-2 border-current ${accentStyle.bracket}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 rounded-bl-[var(--radius-lg)] border-b-2 border-l-2 border-current ${accentStyle.bracket}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-0 bottom-0 h-2.5 w-2.5 rounded-br-[var(--radius-lg)] border-r-2 border-b-2 border-current ${accentStyle.bracket}`}
          />
        </>
      ) : null}
      {children}
    </Tag>
  );
}
