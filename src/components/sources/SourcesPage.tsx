import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  AlertTriangle,
  Pencil,
  Play,
  Plus,
  Radio,
  RefreshCw,
} from 'lucide-react';
import {
  useDeleteRecipe,
  useHealth,
  useRecipes,
  useReloadRecipes,
  useSaveRecipe,
  useScrapeProvider,
} from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';
import { useToast } from '../../hooks/useToast';
import type { Recipe, SaveRecipeInput } from '../../types/engine';
import { extractHostname, formatRelativeTime } from '../../lib/format';
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  PageHeader,
  SegmentedControl,
  type Column,
} from '../ui';
import { RecipeEditorModal } from './RecipeEditorModal';

type SourceFilter = 'all' | 'enabled' | 'js';

export function SourcesPage() {
  const { preferences } = usePreferences();
  const { notify } = useToast();
  const healthQuery = useHealth();
  const recipesQuery = useRecipes();
  const saveMutation = useSaveRecipe();
  const deleteMutation = useDeleteRecipe();
  const reloadMutation = useReloadRecipes();
  const scrapeProviderMutation = useScrapeProvider();

  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<SourceFilter>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [activeScrapeId, setActiveScrapeId] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingRecipe(null);
      setEditorOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const chromeAvailable = healthQuery.data?.chrome_available ?? true;
  const recipes = recipesQuery.data ?? [];

  const filteredRecipes = useMemo(() => {
    if (filter === 'enabled') return recipes.filter((r) => r.enabled);
    if (filter === 'js') return recipes.filter((r) => r.requires_js);
    return recipes;
  }, [recipes, filter]);

  const handleScrapeNow = (recipe: Recipe) => {
    setActiveScrapeId(recipe.id);
    scrapeProviderMutation.mutate(recipe.id, {
      onSuccess: (res) => {
        notify({
          tone: res.status === 'queued' ? 'success' : 'info',
          title: res.status === 'queued' ? `Queued ${recipe.name}` : `Already queued: ${recipe.name}`,
          description: `Job ${res.job_id}`,
        });
      },
      onError: (err) => {
        notify({
          tone: 'error',
          title: `Failed to queue ${recipe.name}`,
          description: err.message,
        });
      },
      onSettled: () => setActiveScrapeId(null),
    });
  };

  const handleReload = () => {
    reloadMutation.mutate(undefined, {
      onSuccess: (res) => {
        notify({
          tone: 'success',
          title: 'Recipes reloaded',
          description: `${res.loaded} recipe definitions loaded from disk.`,
        });
      },
      onError: (err) => {
        notify({
          tone: 'error',
          title: 'Reload failed',
          description: err.message,
        });
      },
    });
  };

  const handleSave = (input: SaveRecipeInput) => {
    saveMutation.mutate(input, {
      onSuccess: (saved) => {
        notify({
          tone: 'success',
          title: editingRecipe ? 'Recipe updated' : 'Recipe created',
          description: saved.name,
        });
        setEditorOpen(false);
        setEditingRecipe(null);
      },
      onError: (err) => {
        notify({
          tone: 'error',
          title: 'Could not save recipe',
          description: err.message,
        });
      },
    });
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        notify({
          tone: 'info',
          title: 'Recipe removed',
          description: id,
        });
        setEditorOpen(false);
        setEditingRecipe(null);
      },
      onError: (err) => {
        notify({
          tone: 'error',
          title: 'Could not delete recipe',
          description: err.message,
        });
      },
    });
  };

  const columns = useMemo<Column<Recipe>[]>(
    () => [
      {
        key: 'name',
        header: 'Source',
        render: (row) => (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
                {row.name}
              </span>
              {!row.enabled && (
                <span className="text-xs text-slate-400 dark:text-slate-500 ascii:text-[var(--ascii-ink-faint)]">
                  Paused
                </span>
              )}
            </div>
            <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] truncate">
              {row.id} · {extractHostname(row.base_url)}
            </p>
          </div>
        ),
      },
      {
        key: 'meta',
        header: 'Category / Region',
        render: (row) => (
          <span className="text-xs text-slate-600 dark:text-slate-300 ascii:text-[var(--ascii-ink)] whitespace-nowrap">
            {row.category} · {row.country}
          </span>
        ),
      },
      {
        key: 'mode',
        header: 'Mode',
        render: (row) => (
          <div className="flex items-center gap-2 text-xs whitespace-nowrap">
            <span className="font-mono text-slate-700 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)]">
              {row.mode}
            </span>
            {row.requires_js && (
              <>
                <span
                  className="text-slate-300 dark:text-slate-700 ascii:text-[var(--ascii-ink-faint)]"
                  aria-hidden="true"
                >
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    chromeAvailable
                      ? 'text-slate-600 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]'
                      : 'text-amber-700 dark:text-amber-400 ascii:text-[var(--ascii-warning)] font-medium'
                  }`}
                  title={
                    chromeAvailable
                      ? 'Uses headless Chrome'
                      : 'Headless Chrome not found — engine will fall back to HTTP'
                  }
                >
                  {!chromeAvailable && <AlertTriangle className="h-3.5 w-3.5" />}
                  <span>JS{!chromeAvailable ? ' (HTTP fallback)' : ''}</span>
                </span>
              </>
            )}
          </div>
        ),
      },
      {
        key: 'updated',
        header: 'Updated',
        align: 'right',
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] whitespace-nowrap">
            {formatRelativeTime(row.updated_at)}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => (
          <div className="inline-flex items-center justify-end gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              loading={activeScrapeId === row.id}
              onClick={() => handleScrapeNow(row)}
              icon={<Play className="h-3 w-3" />}
            >
              Scrape now
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingRecipe(row);
                setEditorOpen(true);
              }}
              aria-label={`Edit ${row.name}`}
              icon={<Pencil className="h-3.5 w-3.5" />}
            >
              Edit
            </Button>
          </div>
        ),
      },
    ],
    [activeScrapeId, chromeAvailable],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sources"
        description="Manage YAML scraper recipes, trigger provider runs, and hot-reload definitions."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              loading={reloadMutation.isPending}
              onClick={handleReload}
              icon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Reload recipes
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingRecipe(null);
                setEditorOpen(true);
              }}
              icon={<Plus className="h-3.5 w-3.5" />}
            >
              New recipe
            </Button>
          </>
        }
      />

      {!chromeAvailable && recipes.some((r) => r.requires_js) && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)] ascii:text-[var(--ascii-warning)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 ascii:text-[var(--ascii-warning)]" />
          <p>
            Chrome was not detected on this host. Recipes marked as requiring JavaScript will fall
            back to plain HTTP fetching until Chrome is installed.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Filter source recipes"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `All (${recipes.length})` },
            { value: 'enabled', label: `Enabled (${recipes.filter((r) => r.enabled).length})` },
            { value: 'js', label: `Requires JS (${recipes.filter((r) => r.requires_js).length})` },
          ]}
        />
      </div>

      {recipesQuery.isError && (
        <ErrorBanner
          title="Could not load source recipes"
          message={recipesQuery.error.message}
          onRetry={() => void recipesQuery.refetch()}
        />
      )}

      <DataTable
        columns={columns}
        rows={filteredRecipes}
        rowKey={(row) => row.id}
        density={preferences.density}
        loading={recipesQuery.isLoading}
        emptyState={
          <EmptyState
            icon={<Radio className="h-4 w-4" />}
            title="No recipes configured"
            description="Create a source recipe or reload recipes from the engine directory."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingRecipe(null);
                  setEditorOpen(true);
                }}
              >
                Create recipe
              </Button>
            }
          />
        }
      />

      <RecipeEditorModal
        open={editorOpen}
        recipe={editingRecipe}
        saving={saveMutation.isPending}
        deleting={deleteMutation.isPending}
        onClose={() => {
          setEditorOpen(false);
          setEditingRecipe(null);
        }}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
