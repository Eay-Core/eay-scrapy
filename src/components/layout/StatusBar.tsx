import { Link } from 'react-router';
import { RefreshCw } from 'lucide-react';
import { useEngine, useHealth, useQueueStats } from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';
import { formatNumber } from '../../lib/format';

export function StatusBar() {
  const { status, error, reconnect } = useEngine();
  const { isAscii } = usePreferences();
  const healthQuery = useHealth();
  const queueQuery = useQueueStats();

  const statusMeta =
    status === 'ready'
      ? {
          dot: 'bg-emerald-500',
          ascii: '[READY]',
          text: 'Engine ready',
          textClass: 'text-emerald-700 dark:text-emerald-400 ascii:text-[var(--ascii-ink-strong)]',
        }
      : status === 'starting'
        ? {
            dot: 'bg-amber-500',
            ascii: '[BOOT ]',
            text: 'Connecting',
            textClass: 'text-amber-700 dark:text-amber-400 ascii:text-[var(--ascii-warning)]',
          }
        : {
            dot: 'bg-red-500',
            ascii: '[DOWN ]',
            text: 'Engine offline',
            textClass: 'text-red-700 dark:text-red-400 ascii:text-[var(--ascii-danger)]',
          };

  const version = healthQuery.data?.version;
  const articleCount = healthQuery.data?.article_count;
  const queue = queueQuery.data;

  return (
    <footer className="flex h-9 shrink-0 items-center justify-between gap-4 border-t border-slate-200 bg-white px-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)] ascii:font-mono ascii:text-[var(--ascii-ink-muted)]">
      <div className="flex items-center gap-3 min-w-0">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          {!isAscii && (
            <span className={`h-2 w-2 rounded-full shrink-0 ${statusMeta.dot}`} aria-hidden="true" />
          )}
          <span className={`font-medium ${statusMeta.textClass}`}>
            {isAscii ? statusMeta.ascii : statusMeta.text}
          </span>
        </span>

        {version && (
          <>
            <span
              className="text-slate-300 dark:text-slate-700 ascii:text-[var(--ascii-ink-faint)]"
              aria-hidden="true"
            >
              {isAscii ? '|' : '·'}
            </span>
            <span className="font-mono tabular-nums whitespace-nowrap">v{version}</span>
          </>
        )}

        {status === 'down' && (
          <button
            type="button"
            onClick={reconnect}
            className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 ascii:text-[var(--ascii-ink-strong)] cursor-pointer whitespace-nowrap"
            title={error ?? 'Reconnect to engine'}
          >
            {!isAscii && <RefreshCw className="h-3 w-3" />}
            <span>{isAscii ? '[Reconnect]' : 'Reconnect'}</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 font-mono tabular-nums whitespace-nowrap overflow-x-auto">
        {typeof articleCount === 'number' && (
          <Link
            to="/articles"
            className="hover:text-slate-900 dark:hover:text-slate-100 ascii:hover:text-[var(--ascii-ink-strong)] transition-colors"
          >
            {isAscii ? `ART:${formatNumber(articleCount)}` : `${formatNumber(articleCount)} articles`}
          </Link>
        )}

        {queue && (
          <>
            <span
              className="text-slate-300 dark:text-slate-700 ascii:text-[var(--ascii-ink-faint)]"
              aria-hidden="true"
            >
              {isAscii ? '|' : '·'}
            </span>
            <Link
              to="/queue"
              className="flex items-center gap-2.5 hover:text-slate-900 dark:hover:text-slate-100 ascii:hover:text-[var(--ascii-ink-strong)] transition-colors"
            >
              <span>
                {isAscii ? `P:${formatNumber(queue.pending)}` : `${formatNumber(queue.pending)} pending`}
              </span>
              <span>
                {isAscii ? `L:${formatNumber(queue.leased)}` : `${formatNumber(queue.leased)} active`}
              </span>
              <span
                className={
                  queue.dead > 0
                    ? 'text-red-600 dark:text-red-400 ascii:text-[var(--ascii-danger)] font-medium'
                    : ''
                }
              >
                {isAscii ? `D:${formatNumber(queue.dead)}` : `${formatNumber(queue.dead)} dead`}
              </span>
            </Link>
          </>
        )}
      </div>
    </footer>
  );
}
