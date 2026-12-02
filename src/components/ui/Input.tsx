import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { usePreferences } from '../../hooks/usePreferences';

const CONTROL_BASE =
  'w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-500/20 dark:disabled:bg-slate-900/50 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:text-[var(--ascii-ink-strong)] ascii:placeholder:text-[var(--ascii-ink-faint)] ascii:focus:border-[var(--ascii-accent)] ascii:focus:ring-0 ascii:disabled:bg-[var(--ascii-surface)] ascii:disabled:text-[var(--ascii-ink-muted)]';

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  const { isAscii } = usePreferences();

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-slate-700 dark:text-slate-300 ascii:text-[var(--ascii-ink)]"
      >
        {isAscii ? `> ${label}` : label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400 ascii:text-[var(--ascii-danger)]">
          {isAscii ? `[ERR] ${error}` : error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CONTROL_BASE} h-9 ${className}`} {...props} />;
}

export function Textarea({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${CONTROL_BASE} py-2 leading-relaxed ${className}`} {...props} />;
}

export function Select({
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${CONTROL_BASE} h-9 pr-8 ${className}`} {...props}>
      {children}
    </select>
  );
}
