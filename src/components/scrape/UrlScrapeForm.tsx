import { useState, type FormEvent } from 'react';
import { Globe } from 'lucide-react';
import { useRecipes, useScrapeUrl } from '../../hooks/engine';
import { useToast } from '../../hooks/useToast';
import type { Article } from '../../types/engine';
import { Button, Field, Select, TextInput } from '../ui';

export interface UrlScrapeFormProps {
  onResult: (article: Article) => void;
}

export function UrlScrapeForm({ onResult }: UrlScrapeFormProps) {
  const { notify } = useToast();
  const recipesQuery = useRecipes();
  const scrapeMutation = useScrapeUrl();

  const [url, setUrl] = useState('');
  const [recipeId, setRecipeId] = useState('');
  const [renderJs, setRenderJs] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setErrorMsg('Enter a valid http:// or https:// URL.');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setErrorMsg('Only http and https URLs are supported.');
        return;
      }
    } catch {
      setErrorMsg('Please enter a well-formed URL including https://.');
      return;
    }

    setErrorMsg(null);
    scrapeMutation.mutate(
      {
        url: trimmed,
        recipe_id: recipeId || undefined,
        render_js: renderJs,
      },
      {
        onSuccess: (article) => {
          onResult(article);
          notify({
            tone: 'success',
            title: 'Article extracted',
            description: article.title,
          });
        },
        onError: (err) => {
          setErrorMsg(err.message);
          notify({
            tone: 'error',
            title: 'Scrape failed',
            description: err.message,
          });
        },
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-ascii-surface="card"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
          Single URL extraction
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
          Runs inline via <code className="font-mono">POST /api/v1/scrape/url</code> and saves the
          extracted article immediately.
        </p>
      </div>

      <Field label="Target URL" htmlFor="scrape-url-input" error={errorMsg ?? undefined}>
        <TextInput
          id="scrape-url-input"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/articles/distributed-crawlers"
          className="font-mono text-xs"
          required
        />
      </Field>

      <Field
        label="Recipe override (optional)"
        htmlFor="scrape-recipe-select"
        hint="Leave on Auto-detect to match by domain or fall back to generic readability."
      >
        <Select
          id="scrape-recipe-select"
          value={recipeId}
          onChange={(e) => setRecipeId(e.target.value)}
        >
          <option value="">Auto-detect recipe</option>
          {(recipesQuery.data ?? []).map((recipe) => (
            <option key={recipe.id} value={recipe.id}>
              {recipe.name} ({recipe.mode})
            </option>
          ))}
        </Select>
      </Field>

      <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 ascii:text-[var(--ascii-ink)] cursor-pointer">
        <input
          type="checkbox"
          checked={renderJs}
          onChange={(e) => setRenderJs(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 ascii:accent-[var(--ascii-accent)]"
        />
        <span>Render JavaScript via headless browser (may take longer)</span>
      </label>

      <div className="flex items-center justify-between gap-3 pt-1">
        <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
          {scrapeMutation.isPending
            ? 'Fetching and extracting page content...'
            : 'Form stays active while extraction runs.'}
        </p>
        <Button
          type="submit"
          variant="primary"
          loading={scrapeMutation.isPending}
          icon={<Globe className="h-3.5 w-3.5" />}
        >
          {scrapeMutation.isPending ? 'Scraping...' : 'Scrape URL'}
        </Button>
      </div>
    </form>
  );
}
