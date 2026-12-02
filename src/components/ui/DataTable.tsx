import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import type { TableDensity } from '../../types/settings';
import { usePreferences } from '../../hooks/usePreferences';

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  widthClass?: string;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  density?: TableDensity;
  loading?: boolean;
  skeletonCount?: number;
  selectedKey?: string | null;
  onRowClick?: (row: T) => void;
  emptyState?: ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  density = 'comfortable',
  loading = false,
  skeletonCount = 6,
  selectedKey,
  onRowClick,
  emptyState,
}: DataTableProps<T>) {
  const { isAscii } = usePreferences();
  const cellPadding = density === 'compact' ? 'py-2 px-4' : 'py-3 px-4';

  if (!loading && rows.length === 0 && emptyState) {
    return (
      <div
        data-ascii-surface="card"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        {emptyState}
      </div>
    );
  }

  return (
    <div
      data-ascii-surface="card"
      className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400 ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:text-[var(--ascii-ink-muted)]">
            {columns.map((col, idx) => (
              <th
                key={col.key}
                className={`py-2.5 px-4 font-medium whitespace-nowrap ${
                  col.align === 'right' ? 'text-right' : 'text-left'
                } ${isAscii && idx > 0 ? 'border-l border-dashed border-[var(--ascii-border-subtle)]' : ''} ${
                  col.widthClass ?? ''
                }`}
              >
                {isAscii ? col.header.toUpperCase() : col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 ascii:divide-[var(--ascii-border-subtle)]">
          {loading
            ? Array.from({ length: skeletonCount }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  {columns.map((col) => (
                    <td key={col.key} className={cellPadding}>
                      {isAscii ? (
                        <span className="font-mono text-xs text-[var(--ascii-ink-faint)] animate-pulse">
                          [..........]
                        </span>
                      ) : (
                        <div
                          className={`h-4 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800 ${
                            col.align === 'right' ? 'ml-auto w-16' : 'w-3/4'
                          }`}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row, rowIdx) => {
                const key = rowKey(row);
                const isSelected = selectedKey === key;
                const clickable = Boolean(onRowClick);
                return (
                  <motion.tr
                    key={key}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.18,
                      delay: Math.min(rowIdx * 0.025, 0.2),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    onClick={clickable ? () => onRowClick?.(row) : undefined}
                    className={`transition-colors duration-100 ${
                      clickable ? 'cursor-pointer' : ''
                    } ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-950/35 ascii:bg-[var(--ascii-accent-soft)]'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 ascii:hover:bg-[var(--ascii-hover)]'
                    }`}
                  >
                    {columns.map((col, colIdx) => (
                      <td
                        key={col.key}
                        className={`${cellPadding} align-middle text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink)] ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        } ${
                          isAscii && colIdx > 0
                            ? 'border-l border-dashed border-[var(--ascii-border-subtle)]'
                            : ''
                        } ${col.widthClass ?? ''}`}
                      >
                        <div className="flex items-center gap-1.5 justify-start">
                          {isAscii && colIdx === 0 && clickable && (
                            <span
                              className={`font-mono text-xs shrink-0 ${
                                isSelected
                                  ? 'text-[var(--ascii-ink-strong)]'
                                  : 'text-[var(--ascii-ink-faint)]'
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected ? '>' : ' '}
                            </span>
                          )}
                          <div className={col.align === 'right' ? 'w-full text-right' : 'min-w-0 flex-1'}>
                            {col.render(row)}
                          </div>
                        </div>
                      </td>
                    ))}
                  </motion.tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}
