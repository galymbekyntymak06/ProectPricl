import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

export type CyberButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type CyberButtonSize = 'sm' | 'md' | 'lg';

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

interface CommonProps {
  children: ReactNode;
  variant?: CyberButtonVariant;
  size?: CyberButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
}

type ButtonElementProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'> & {
    to?: undefined;
  };

type RouterLinkProps = CommonProps &
  Omit<LinkProps, 'children' | 'className'> & {
    to: string;
  };

export type CyberButtonProps = ButtonElementProps | RouterLinkProps;

const VARIANT_CLASSES: Record<CyberButtonVariant, string> = {
  primary:
    'bg-[var(--cta-bg)] text-[var(--cta-text)] border border-transparent hover:bg-[var(--cta-bg-hover)] hover:shadow-[var(--glow-cyan)]',
  secondary:
    'bg-[var(--bg-glass)] text-[var(--text-primary)] border border-[var(--border-accent)] hover:bg-[var(--bg-glass-hover)] hover:border-[var(--accent-cyan)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-glass)]',
  danger:
    'bg-[var(--cta-danger-bg)] text-[var(--cta-danger-text)] border border-transparent hover:bg-[var(--cta-danger-bg-hover)] hover:shadow-[var(--glow-red)]',
};

const SIZE_CLASSES: Record<CyberButtonSize, string> = {
  sm: 'min-h-10 px-[var(--space-3)] py-[var(--space-2)] text-[length:var(--font-size-xs)] rounded-[var(--radius-sm)]',
  md: 'min-h-11 px-[var(--space-5)] py-[var(--space-2)] text-[length:var(--font-size-sm)] rounded-[var(--radius-md)]',
  lg: 'min-h-12 px-[var(--space-6)] py-[var(--space-3)] text-[length:var(--font-size-base)] rounded-[var(--radius-md)]',
};

/**
 * Кибер-кнопка (или ссылка React Router при передаче prop `to`) с мягким свечением
 * и GPU-волной отклика при нажатии. Анимация отключается при prefers-reduced-motion.
 */
export function CyberButton(props: CyberButtonProps) {
  const {
    children,
    variant = 'primary',
    size = 'md',
    leftIcon,
    rightIcon,
    className = '',
  } = props;

  const prefersReducedMotion = usePrefersReducedMotion();
  const [ripples, setRipples] = useState<RippleWave[]>([]);
  const nextIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      for (const timer of activeTimers) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const triggerRipple = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (prefersReducedMotion) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      const hasPointer = event.clientX !== 0 || event.clientY !== 0;
      const x = hasPointer ? event.clientX - rect.left : rect.width / 2;
      const y = hasPointer ? event.clientY - rect.top : rect.height / 2;
      const id = ++nextIdRef.current;

      setRipples((prev) => [...prev.slice(-2), { id, x, y }]);
      const timer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 420);
      timersRef.current.push(timer);
    },
    [prefersReducedMotion],
  );

  const baseClasses = [
    'group relative inline-flex shrink-0 items-center justify-center gap-2.5 overflow-hidden font-semibold whitespace-nowrap select-none',
    'transition-[transform,background-color,border-color,box-shadow,color] duration-[var(--duration-fast)] ease-[var(--ease-out-expo)]',
    'active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {/* Мягкий блик при наведении (transform + opacity) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-[transform,opacity] duration-[var(--duration-slow)] ease-[var(--ease-out-expo)] group-hover:translate-x-full group-hover:opacity-100"
      />
      {ripples.map((wave) => (
        <span
          key={wave.id}
          aria-hidden="true"
          className="cyber-ripple-ring pointer-events-none absolute h-20 w-20 rounded-full bg-white/35"
          style={{ left: wave.x, top: wave.y }}
        />
      ))}
      {leftIcon ? <span className="relative z-10 shrink-0">{leftIcon}</span> : null}
      <span className="relative z-10">{children}</span>
      {rightIcon ? <span className="relative z-10 shrink-0">{rightIcon}</span> : null}
    </>
  );

  if (typeof props.to === 'string') {
    const {
      to,
      variant: _variant,
      size: _size,
      leftIcon: _leftIcon,
      rightIcon: _rightIcon,
      className: _className,
      children: _children,
      onClick,
      ...linkRest
    } = props;

    return (
      <Link
        to={to}
        className={baseClasses}
        onClick={(event) => {
          triggerRipple(event);
          onClick?.(event);
        }}
        {...linkRest}
      >
        {content}
      </Link>
    );
  }

  const {
    to: _to,
    variant: _variant,
    size: _size,
    leftIcon: _leftIcon,
    rightIcon: _rightIcon,
    className: _className,
    children: _children,
    type = 'button',
    onClick,
    ...buttonRest
  } = props;

  return (
    <button
      type={type}
      className={baseClasses}
      onClick={(event) => {
        triggerRipple(event);
        onClick?.(event);
      }}
      {...buttonRest}
    >
      {content}
    </button>
  );
}
