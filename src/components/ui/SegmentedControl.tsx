import { useId } from 'react';
import { motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  const layoutId = useId();
  const { isAscii } = usePreferences();

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)]"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`relative rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-blue-600 ascii:rounded-none cursor-pointer ${
              active
                ? 'text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-accent-ink)]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 ascii:text-[var(--ascii-ink)] ascii:hover:text-[var(--ascii-ink-strong)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${layoutId}`}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-md bg-white shadow-xs dark:bg-slate-800 ascii:rounded-none ascii:bg-[var(--ascii-accent)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">
              {isAscii ? `${active ? '[*] ' : '[ ] '}${option.label}` : option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
