import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';

export interface MetricItem {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}

const TONE_CLASS: Record<NonNullable<MetricItem['tone']>, string> = {
  default: 'text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]',
  success: 'text-emerald-700 dark:text-emerald-400 ascii:text-[var(--ascii-success)]',
  warning: 'text-amber-700 dark:text-amber-400 ascii:text-[var(--ascii-warning)]',
  danger: 'text-red-700 dark:text-red-400 ascii:text-[var(--ascii-danger)]',
};

function buildAsciiMeter(value: string | number): string {
  const numeric = typeof value === 'number' ? value : Number.parseInt(String(value).replace(/,/g, ''), 10);
  if (Number.isNaN(numeric) || numeric <= 0) return '[..........]';
  const filled = Math.min(10, Math.max(1, Math.round(Math.log10(numeric + 1) * 4)));
  return `[${'#'.repeat(filled)}${'.'.repeat(10 - filled)}]`;
}

export function MetricStrip({
  items,
  action,
}: {
  items: MetricItem[];
  action?: ReactNode;
}) {
  const { isAscii } = usePreferences();

  return (
    <div
      data-ascii-surface="card"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid grid-cols-2 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 ascii:divide-[var(--ascii-border-subtle)]">
        {items.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04, duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 py-4"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
              {isAscii ? item.label.toUpperCase() : item.label}
            </p>
            <motion.p
              key={String(item.value)}
              initial={{ opacity: 0.5, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={`mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${
                TONE_CLASS[item.tone ?? 'default']
              }`}
            >
              {item.value}
            </motion.p>
            {isAscii ? (
              <p className="mt-1 font-mono text-[11px] text-[var(--ascii-ink-muted)]">
                {buildAsciiMeter(item.value)}
              </p>
            ) : (
              item.hint && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.hint}</p>
              )
            )}
          </motion.div>
        ))}
      </div>
      {action && (
        <div className="border-t border-slate-200 px-5 py-3 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border-subtle)]">
          {action}
        </div>
      )}
    </div>
  );
}
