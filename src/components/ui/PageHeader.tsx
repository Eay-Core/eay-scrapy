import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';

export interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  const { isAscii } = usePreferences();

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border)]"
    >
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
          {isAscii ? `+-- ${title.toUpperCase()} --+` : title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 ascii:text-xs ascii:text-[var(--ascii-ink-muted)]">
            {isAscii ? `| ${description}` : description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </motion.div>
  );
}
