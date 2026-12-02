import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Compass } from 'lucide-react';
import { useRecipes, useStartCrawl } from '../../hooks/engine';
import { useToast } from '../../hooks/useToast';
import { Button, Field, Select, TextInput } from '../ui';

interface QueuedCrawl {
  job_id: string;
  target: string;
  max_depth: number;
  max_pages: number;
}

export function DomainCrawlForm() {
  const { notify } = useToast();
  const recipesQuery = useRecipes();
  const crawlMutation = useStartCrawl();

  const [target, setTarget] = useState('');
  const [maxDepth, setMaxDepth] = useState('2');
  const [maxPages, setMaxPages] = useState('40');
  const [recipeId, setRecipeId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentCrawls, setRecentCrawls] = useState<QueuedCrawl[]>([]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = target.trim();
    if (!trimmed) {
      setErrorMsg('Enter a starting domain or URL to crawl.');
      return;
    }

    const depthNum = Number.parseInt(maxDepth, 10);
    const pagesNum = Number.parseInt(maxPages, 10);
    if (Number.isNaN(depthNum) || depthNum < 1 || depthNum > 10) {
      setErrorMsg('Max depth must be between 1 and 10.');
      return;
    }
    if (Number.isNaN(pagesNum) || pagesNum < 1 || pagesNum > 5000) {
      setErrorMsg('Max pages must be between 1 and 5,000.');
      return;
    }

    setErrorMsg(null);
    crawlMutation.mutate(
      {
        target: trimmed,
        max_depth: depthNum,
        max_pages: pagesNum,
        recipe_id: recipeId || undefined,
      },
      {
        onSuccess: (res) => {
          setRecentCrawls((prev) => [
            { job_id: res.job_id, target: trimmed, max_depth: depthNum, max_pages: pagesNum },
            ...prev.slice(0, 4),
          ]);
          setTarget('');
          notify({
            tone: 'success',
            title: 'Crawl job queued',
            description: `Job ${res.job_id} added to the worker queue.`,
          });
        },
        onError: (err) => {
          setErrorMsg(err.message);
          notify({
            tone: 'error',
            title: 'Could not enqueue crawl',
            description: err.message,
          });
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        data-ascii-surface="card"
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
            Domain crawl
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
            Enqueues a multi-page background crawl via{' '}
            <code className="font-mono">POST /api/v1/crawl</code>.
          </p>
        </div>

        <Field label="Seed URL or domain" htmlFor="crawl-target" error={errorMsg ?? undefined}>
          <TextInput
            id="crawl-target"
            type="url"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="https://engineering.example.com/blog"
            className="font-mono text-xs"
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Max depth" htmlFor="crawl-depth" hint="Link hops from seed (1–10)">
            <TextInput
              id="crawl-depth"
              type="number"
              min={1}
              max={10}
              value={maxDepth}
              onChange={(e) => setMaxDepth(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>

          <Field label="Max pages" htmlFor="crawl-pages" hint="Upper bound per job">
            <TextInput
              id="crawl-pages"
              type="number"
              min={1}
              max={5000}
              value={maxPages}
              onChange={(e) => setMaxPages(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>
        </div>

        <Field label="Recipe override (optional)" htmlFor="crawl-recipe">
          <Select
            id="crawl-recipe"
            value={recipeId}
            onChange={(e) => setRecipeId(e.target.value)}
          >
            <option value="">Auto-detect recipe</option>
            {(recipesQuery.data ?? []).map((recipe) => (
              <option key={recipe.id} value={recipe.id}>
                {recipe.name}
              </option>
            ))}
          </Select>
        </Field>

        <div className="flex items-center justify-end pt-1">
          <Button
            type="submit"
            variant="primary"
            loading={crawlMutation.isPending}
            icon={<Compass className="h-3.5 w-3.5" />}
          >
            Start crawl
          </Button>
        </div>
      </form>

      {recentCrawls.length > 0 && (
        <div
          data-ascii-surface="card"
          className="rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 ascii:text-[var(--ascii-ink-strong)]">
              Recently queued crawls
            </h3>
            <Link
              to="/queue"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 ascii:text-[var(--ascii-ink-strong)] ascii:underline"
            >
              View queue
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800 ascii:divide-[var(--ascii-border-subtle)]">
            {recentCrawls.map((item) => (
              <li key={item.job_id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="font-mono text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)] truncate">
                    {item.target}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                    depth {item.max_depth} · max {item.max_pages} pages
                  </p>
                </div>
                <span className="font-mono text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink)] shrink-0">
                  {item.job_id}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
