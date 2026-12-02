import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const { isAscii } = usePreferences();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.22 }}
      className="flex flex-col items-center justify-center px-6 py-14 text-center"
    >
      {isAscii ? (
        <pre className="font-mono text-xs leading-tight text-[var(--ascii-ink-muted)] select-none">
          {'+---------+\n|  EMPTY  |\n+---------+'}
        </pre>
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
          {icon}
        </div>
      )}
      <h3 className="mt-3.5 text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}
