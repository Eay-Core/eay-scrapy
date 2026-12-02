import { useMemo } from 'react';
import { Server } from 'lucide-react';
import { useProxies } from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';
import type { ProxyHealthState, ProxyStatus } from '../../types/engine';
import { formatNumber, formatRelativeTime, maskProxyCredentials } from '../../lib/format';
import { DataTable, EmptyState, ErrorBanner, type Column } from '../ui';

const STATUS_DISPLAY: Record<ProxyHealthState, { label: string; className: string }> = {
  healthy: {
    label: 'Healthy',
    className: 'text-emerald-700 dark:text-emerald-400 ascii:text-[var(--ascii-success)] font-medium',
  },
  degraded: {
    label: 'Degraded',
    className: 'text-amber-700 dark:text-amber-400 ascii:text-[var(--ascii-warning)] font-medium',
  },
  unhealthy: {
    label: 'Unhealthy',
    className: 'text-red-700 dark:text-red-400 ascii:text-[var(--ascii-danger)] font-medium',
  },
};

export function ProxyHealthTable() {
  const { preferences } = usePreferences();
  const proxiesQuery = useProxies();

  const columns = useMemo<Column<ProxyStatus>[]>(
    () => [
      {
        key: 'url',
        header: 'Proxy endpoint',
        render: (row) => (
          <div className="min-w-0">
            <p className="font-mono text-xs text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)] truncate">
              {maskProxyCredentials(row.url)}
            </p>
            {row.last_error && (
              <p className="mt-0.5 text-xs text-red-600 dark:text-red-400 ascii:text-[var(--ascii-warning)] truncate max-w-md">
                {row.last_error}
              </p>
            )}
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Health',
        render: (row) => {
          const meta = STATUS_DISPLAY[row.status];
          return <span className={`text-xs whitespace-nowrap ${meta.className}`}>{meta.label}</span>;
        },
      },
      {
        key: 'latency',
        header: 'Latency',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 ascii:text-[var(--ascii-ink)]">
            {row.latency_ms !== null ? `${formatNumber(row.latency_ms)} ms` : '—'}
          </span>
        ),
      },
      {
        key: 'counts',
        header: 'Success / Fail',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 ascii:text-[var(--ascii-ink)]">
            {formatNumber(row.success_count)} / {formatNumber(row.failure_count)}
          </span>
        ),
      },
      {
        key: 'checked',
        header: 'Checked',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] whitespace-nowrap">
            {formatRelativeTime(row.last_checked_at)}
          </span>
        ),
      },
    ],
    [],
  );

  if (proxiesQuery.isError) {
    return (
      <ErrorBanner
        title="Could not load proxy health"
        message={proxiesQuery.error.message}
        onRetry={() => void proxiesQuery.refetch()}
      />
    );
  }

  return (
    <DataTable
      columns={columns}
      rows={proxiesQuery.data ?? []}
      rowKey={(row) => row.url}
      density={preferences.density}
      loading={proxiesQuery.isLoading}
      skeletonCount={3}
      emptyState={
        <EmptyState
          icon={<Server className="h-4 w-4" />}
          title="Direct connection active"
          description="No proxies are configured in the engine pool. Add proxy URLs below and restart the engine to route traffic through them."
        />
      }
    />
  );
}
