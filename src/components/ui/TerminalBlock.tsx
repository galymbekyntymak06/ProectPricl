import type { HTMLAttributes, ReactNode } from 'react';
import { Terminal } from 'lucide-react';

export interface TerminalBlockProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  title?: string;
  showCursor?: boolean;
}

/**
 * Контейнер в стиле чистого терминала с моноширинным шрифтом JetBrains Mono
 * и опциональным мигающим курсором без декоративного визуального шума.
 */
export function TerminalBlock({
  children,
  title,
  showCursor = false,
  className = '',
  ...rest
}: TerminalBlockProps) {
  return (
    <div
      className={`overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-terminal)] bg-[var(--bg-terminal)] text-[var(--text-terminal)] shadow-[var(--shadow-hud)] ${className}`.trim()}
      {...rest}
    >
      {title ? (
        <div className="flex items-center gap-2 border-b border-white/10 px-[var(--space-4)] py-[var(--space-2)] text-[length:var(--font-size-xs)] font-medium text-[var(--text-terminal-muted)]">
          <Terminal
            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]"
            aria-hidden="true"
          />
          <span className="truncate font-mono">{title}</span>
        </div>
      ) : null}

      <div className="p-[var(--space-4)] font-mono text-[length:var(--font-size-sm)] leading-relaxed">
        {children}
        {showCursor ? <span className="terminal-cursor ml-1" aria-hidden="true" /> : null}
      </div>
    </div>
  );
}
