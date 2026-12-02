import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight, FileText, Search } from 'lucide-react';
import { useArticle, useArticles, useRecipes } from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';
import type { Article } from '../../types/engine';
import { extractHostname, formatNumber, formatRelativeTime } from '../../lib/format';
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  PageHeader,
  SegmentedControl,
  Select,
  TextInput,
  type Column,
} from '../ui';
import { ArticleDetailPanel } from './ArticleDetailPanel';

const PAGE_SIZE = 12;

export function ArticlesPage() {
  const { preferences, setDensity, setLastProviderFilter } = usePreferences();
  const [provider, setProvider] = useState<string>(preferences.lastProviderFilter);
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [offset, setOffset] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setOffset(0);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const recipesQuery = useRecipes();
  const articlesQuery = useArticles({
    provider: provider || undefined,
    q: debouncedQuery || undefined,
    limit: PAGE_SIZE,
    offset,
  });

  const articles = articlesQuery.data?.items ?? [];
  const total = articlesQuery.data?.total ?? 0;

  // Auto-select first item on initial load so desktop split-view feels immediate
  useEffect(() => {
    if (!selectedId && articles.length > 0) {
      setSelectedId(articles[0].id);
    }
  }, [articles, selectedId]);

  const selectedArticleQuery = useArticle(selectedId);

  const handleProviderChange = (nextProvider: string) => {
    setProvider(nextProvider);
    setLastProviderFilter(nextProvider);
    setOffset(0);
  };

  const columns = useMemo<Column<Article>[]>(
    () => [
      {
        key: 'title',
        header: 'Article',
        render: (row) => (
          <div className="min-w-0 max-w-md">
            <p className="truncate font-medium text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
              {row.title}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] truncate">
              <span>{row.provider_name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{extractHostname(row.url)}</span>
            </p>
          </div>
        ),
      },
      {
        key: 'category',
        header: 'Category',
        render: (row) => (
          <span className="text-xs text-slate-600 dark:text-slate-300 ascii:text-[var(--ascii-ink)] whitespace-nowrap">
            {row.category ?? '—'}
            {row.country ? ` · ${row.country}` : ''}
          </span>
        ),
      },
      {
        key: 'words',
        header: 'Words',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 ascii:text-[var(--ascii-ink)]">
            {formatNumber(row.word_count)}
          </span>
        ),
      },
      {
        key: 'scraped_at',
        header: 'Scraped',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] whitespace-nowrap">
            {formatRelativeTime(row.scraped_at)}
          </span>
        ),
      },
    ],
    [],
  );

  const pageStart = total === 0 ? 0 : offset + 1;
  const pageEnd = Math.min(offset + PAGE_SIZE, total);
  const canPrev = offset > 0;
  const canNext = offset + PAGE_SIZE < total;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Articles"
        description="Browse and inspect scraped content stored by the engine."
        actions={
          <Link to="/scrape">
            <Button variant="primary" size="sm">
              Scrape URL
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-[260px]">
          <div className="relative flex-1 max-w-xs min-w-[200px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <TextInput
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search titles or text..."
              aria-label="Search articles"
              className="pl-8"
            />
          </div>

          <div className="w-48">
            <Select
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value)}
              aria-label="Filter by source provider"
            >
              <option value="">All sources</option>
              {(recipesQuery.data ?? []).map((recipe) => (
                <option key={recipe.id} value={recipe.id}>
                  {recipe.name}
                </option>
              ))}
            </Select>
          </div>

          {(provider || searchInput) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput('');
                setDebouncedQuery('');
                handleProviderChange('');
              }}
            >
              Clear
            </Button>
          )}
        </div>

        <SegmentedControl
          ariaLabel="Table row density"
          value={preferences.density}
          onChange={setDensity}
          options={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' },
          ]}
        />
      </div>

      {articlesQuery.isError && (
        <ErrorBanner
          title="Could not load articles"
          message={articlesQuery.error.message}
          onRetry={() => void articlesQuery.refetch()}
        />
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <DataTable
            columns={columns}
            rows={articles}
            rowKey={(row) => row.id}
            density={preferences.density}
            loading={articlesQuery.isLoading}
            selectedKey={selectedId}
            onRowClick={(row) => setSelectedId(row.id)}
            emptyState={
              <EmptyState
                icon={<FileText className="h-4 w-4" />}
                title="No articles found"
                description={
                  provider || debouncedQuery
                    ? 'No stored articles match the active search or source filter.'
                    : 'Run a source scrape or submit a single URL to populate the library.'
                }
                action={
                  <Link to="/scrape">
                    <Button variant="primary" size="sm">
                      Scrape first URL
                    </Button>
                  </Link>
                }
              />
            }
          />

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">
              Showing {formatNumber(pageStart)}–{formatNumber(pageEnd)} of {formatNumber(total)}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={!canPrev}
                onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                icon={<ChevronLeft className="h-3.5 w-3.5" />}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!canNext}
                onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <ArticleDetailPanel
            article={selectedArticleQuery.data ?? null}
            loading={Boolean(selectedId) && selectedArticleQuery.isLoading}
            onClose={selectedId ? () => setSelectedId(null) : undefined}
          />
        </div>
      </div>
    </div>
  );
}
