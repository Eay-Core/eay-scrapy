import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-blue-600 text-white border border-blue-600 hover:bg-blue-700 hover:border-blue-700 dark:bg-blue-500 dark:border-blue-500 dark:hover:bg-blue-600 ascii:bg-[var(--ascii-accent)] ascii:text-[var(--ascii-accent-ink)] ascii:border-[var(--ascii-accent)] ascii:hover:opacity-90 ascii:rounded-none',
  secondary:
    'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 ascii:bg-[var(--ascii-surface)] ascii:text-[var(--ascii-ink-strong)] ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:hover:border-[var(--ascii-accent)] ascii:hover:bg-[var(--ascii-hover)] ascii:rounded-none',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 ascii:text-[var(--ascii-ink-muted)] ascii:hover:bg-[var(--ascii-hover)] ascii:hover:text-[var(--ascii-ink-strong)] ascii:rounded-none',
  danger:
    'bg-white text-red-600 border border-red-200 hover:bg-red-50 hover:border-red-300 dark:bg-slate-900 dark:text-red-400 dark:border-red-900/60 dark:hover:bg-red-950/50 ascii:bg-[var(--ascii-surface)] ascii:text-[var(--ascii-danger)] ascii:border-dashed ascii:border-red-500/60 ascii:hover:bg-red-950/30 ascii:rounded-none',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const { isAscii } = usePreferences();

  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.1 }}
      className={`inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ascii:focus-visible:outline-[var(--ascii-accent)] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {isAscii ? (
        <span className="inline-flex items-center gap-1.5 font-mono">
          <span aria-hidden="true" className="opacity-70">
            [
          </span>
          {loading ? <span aria-hidden="true">...</span> : null}
          <span>{children}</span>
          <span aria-hidden="true" className="opacity-70">
            ]
          </span>
        </span>
      ) : (
        <>
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            icon
          )}
          {children}
        </>
      )}
    </motion.button>
  );
}
