import { ExternalLink, FileText, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Article } from '../../types/engine';
import { usePreferences } from '../../hooks/usePreferences';
import { extractHostname, formatDateTime, formatNumber } from '../../lib/format';

export interface ArticleDetailPanelProps {
  article: Article | null;
  loading?: boolean;
  onClose?: () => void;
}

export function ArticleDetailPanel({ article, loading = false, onClose }: ArticleDetailPanelProps) {
  const { isAscii } = usePreferences();

  if (loading) {
    return (
      <div
        data-ascii-surface="card"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        {isAscii ? (
          <div className="space-y-2 font-mono text-xs text-[var(--ascii-ink-muted)] animate-pulse">
            <p>[ LOADING ARTICLE... ]</p>
            <p>==============================</p>
            <p>........................</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
            <div className="mt-6 space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="h-3.5 w-full animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
              <div className="h-3.5 w-11/12 animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
              <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!article) {
    return (
      <div
        data-ascii-surface="card"
        className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900"
      >
        {isAscii ? (
          <pre className="font-mono text-xs leading-tight text-[var(--ascii-ink-muted)] select-none">
            {'+------------+\n|   READER   |\n+------------+'}
          </pre>
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/60">
            <FileText className="h-4 w-4" />
          </div>
        )}
        <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300 ascii:text-[var(--ascii-ink-strong)]">
          Select an article to inspect
        </p>
        <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
          Extracted text, source metadata, and the original URL appear here.
        </p>
      </div>
    );
  }

  const metadataEntries = Object.entries(article.metadata ?? {}).filter(
    ([, val]) => val !== null && val !== undefined && val !== '',
  );

  return (
    <AnimatePresence mode="wait">
      <motion.article
        key={article.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        data-ascii-surface="card"
        className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="border-b border-slate-200 px-6 py-5 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border)]">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
              {isAscii ? `> ${article.title}` : article.title}
            </h2>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close article detail"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 ascii:rounded-none ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-muted)] ascii:hover:bg-[var(--ascii-hover)] cursor-pointer shrink-0"
              >
                {isAscii ? '[x]' : <X className="h-4 w-4" />}
              </button>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
            <span className="font-medium text-slate-700 dark:text-slate-300 ascii:text-[var(--ascii-ink-strong)]">
              {article.provider_name}
            </span>
            {article.author && (
              <>
                <span aria-hidden="true">{isAscii ? '|' : '·'}</span>
                <span>{article.author}</span>
              </>
            )}
            <span aria-hidden="true">{isAscii ? '|' : '·'}</span>
            <span className="font-mono tabular-nums">
              {formatDateTime(article.published_at ?? article.scraped_at)}
            </span>
            <span aria-hidden="true">{isAscii ? '|' : '·'}</span>
            <span className="font-mono tabular-nums">{formatNumber(article.word_count)} words</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] truncate max-w-[280px]">
              {extractHostname(article.url)}
            </span>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 ascii:text-[var(--ascii-ink-strong)] ascii:hover:underline whitespace-nowrap"
            >
              <span>{isAscii ? '[Open original ->]' : 'Open original'}</span>
              {!isAscii && <ExternalLink className="h-3 w-3" />}
            </a>
          </div>
        </div>

        <div className="space-y-5 px-6 py-5">
          {article.summary && (
            <p className="text-sm font-medium leading-relaxed text-slate-700 dark:text-slate-300 ascii:text-xs ascii:text-[var(--ascii-ink-strong)]">
              {article.summary}
            </p>
          )}

          <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ascii:text-xs ascii:text-[var(--ascii-ink)]">
            {article.content.split(/\n{2,}/).map((paragraph, idx) => (
              <p key={idx} className="whitespace-pre-wrap">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border-subtle)]">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 ascii:text-[var(--ascii-ink-strong)]">
              {isAscii ? '+-- METADATA --+' : 'Metadata'}
            </h3>
            <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                  Article ID
                </dt>
                <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)] truncate">
                  {article.id}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                  Scraped
                </dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)]">
                  {formatDateTime(article.scraped_at)}
                </dd>
              </div>
              {article.category && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                    Category
                  </dt>
                  <dd className="mt-0.5 text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)]">
                    {article.category}
                  </dd>
                </div>
              )}
              {article.country && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                    Country
                  </dt>
                  <dd className="mt-0.5 text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)]">
                    {article.country}
                  </dd>
                </div>
              )}
              {metadataEntries.map(([key, value]) => (
                <div key={key}>
                  <dt className="text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                    {key}
                  </dt>
                  <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)] truncate">
                    {String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </motion.article>
    </AnimatePresence>
  );
}
