import { useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, RotateCcw } from 'lucide-react';
import { useDeadJobs, useQueueStats, useRetryDeadJob } from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';
import { useToast } from '../../hooks/useToast';
import type { DeadJob } from '../../types/engine';
import { formatJobKindLabel, formatNumber, formatRelativeTime } from '../../lib/format';
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  MetricStrip,
  PageHeader,
  type Column,
  type MetricItem,
} from '../ui';

export function QueuePage() {
  const { preferences } = usePreferences();
  const { notify } = useToast();
  const statsQuery = useQueueStats();
  const deadJobsQuery = useDeadJobs();
  const retryMutation = useRetryDeadJob();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const stats = statsQuery.data;
  const isBusy = Boolean(stats && (stats.pending > 0 || stats.leased > 0));

  const metrics = useMemo<MetricItem[]>(
    () => [
      {
        label: 'Pending',
        value: stats ? formatNumber(stats.pending) : '—',
        hint: 'Waiting for a worker',
        tone: stats && stats.pending > 0 ? 'warning' : 'default',
      },
      {
        label: 'Leased',
        value: stats ? formatNumber(stats.leased) : '—',
        hint: 'Currently running',
        tone: stats && stats.leased > 0 ? 'success' : 'default',
      },
      {
        label: 'Done',
        value: stats ? formatNumber(stats.done) : '—',
        hint: 'Completed jobs',
      },
      {
        label: 'Dead letters',
        value: stats ? formatNumber(stats.dead) : '—',
        hint: 'Exhausted retries',
        tone: stats && stats.dead > 0 ? 'danger' : 'default',
      },
    ],
    [stats],
  );

  const handleRetry = (job: DeadJob) => {
    setRetryingId(job.id);
    retryMutation.mutate(job.id, {
      onSuccess: () => {
        notify({
          tone: 'success',
          title: 'Job requeued',
          description: `Dead job ${job.id} returned to pending queue.`,
        });
      },
      onError: (err) => {
        notify({
          tone: 'error',
          title: 'Retry failed',
          description: err.message,
        });
      },
      onSettled: () => setRetryingId(null),
    });
  };

  const columns = useMemo<Column<DeadJob>[]>(
    () => [
      {
        key: 'kind',
        header: 'Job',
        render: (row) => {
          const { label, detail } = formatJobKindLabel(row.kind);
          return (
            <div className="min-w-0 max-w-md">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
                {label} ·{' '}
                <span className="font-mono text-xs text-slate-500 ascii:text-[var(--ascii-ink-muted)]">
                  {row.id}
                </span>
              </p>
              <p className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                {detail}
              </p>
            </div>
          );
        },
      },
      {
        key: 'error',
        header: 'Last error',
        render: (row) => (
          <p className="max-w-md text-xs text-red-700 dark:text-red-400 ascii:text-[var(--ascii-danger)] break-words">
            {row.last_error}
          </p>
        ),
      },
      {
        key: 'attempts',
        header: 'Attempts',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 ascii:text-[var(--ascii-ink)]">
            {row.attempts}
          </span>
        ),
      },
      {
        key: 'failed_at',
        header: 'Failed',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] whitespace-nowrap">
            {formatRelativeTime(row.failed_at)}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        render: (row) => (
          <Button
            variant="secondary"
            size="sm"
            loading={retryingId === row.id}
            onClick={() => handleRetry(row)}
            icon={<RotateCcw className="h-3 w-3" />}
          >
            Retry
          </Button>
        ),
      },
    ],
    [retryingId],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Queue"
        description={
          isBusy
            ? 'Workers active — polling queue stats every 3 seconds.'
            : 'Queue idle — polling queue stats every 15 seconds.'
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            loading={statsQuery.isFetching || deadJobsQuery.isFetching}
            onClick={() => {
              void statsQuery.refetch();
              void deadJobsQuery.refetch();
            }}
            icon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      {statsQuery.isError && (
        <ErrorBanner
          title="Could not fetch queue metrics"
          message={statsQuery.error.message}
          onRetry={() => void statsQuery.refetch()}
        />
      )}

      <MetricStrip items={metrics} />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
              Dead-letter queue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
              Jobs that failed all automatic retry attempts. Inspect the last error or requeue them.
            </p>
          </div>
        </div>

        {deadJobsQuery.isError && (
          <ErrorBanner
            title="Could not load dead-letter jobs"
            message={deadJobsQuery.error.message}
            onRetry={() => void deadJobsQuery.refetch()}
          />
        )}

        <DataTable
          columns={columns}
          rows={deadJobsQuery.data ?? []}
          rowKey={(row) => row.id}
          density={preferences.density}
          loading={deadJobsQuery.isLoading}
          emptyState={
            <EmptyState
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
              title="No dead-letter jobs"
              description="All recent provider scrapes and domain crawls completed without exhausting retries."
            />
          }
        />
      </section>
    </div>
  );
}
