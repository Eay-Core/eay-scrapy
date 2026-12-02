import { useEffect, useState, type FormEvent } from 'react';
import type { Recipe, RecipeMode, SaveRecipeInput } from '../../types/engine';
import { Button, Field, Modal, Select, TextInput } from '../ui';

export interface RecipeEditorModalProps {
  open: boolean;
  recipe: Recipe | null;
  saving: boolean;
  deleting: boolean;
  onClose: () => void;
  onSave: (input: SaveRecipeInput) => void;
  onDelete?: (id: string) => void;
}

const MODES: RecipeMode[] = ['rss', 'html', 'sitemap', 'api', 'social'];

function slugifyId(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function RecipeEditorModal({
  open,
  recipe,
  saving,
  deleting,
  onClose,
  onSave,
  onDelete,
}: RecipeEditorModalProps) {
  const isEditing = Boolean(recipe);

  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [category, setCategory] = useState('Technology');
  const [country, setCountry] = useState('US');
  const [mode, setMode] = useState<RecipeMode>('rss');
  const [rateLimitMs, setRateLimitMs] = useState('1500');
  const [requiresJs, setRequiresJs] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [titleSelector, setTitleSelector] = useState('');
  const [contentSelector, setContentSelector] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    if (recipe) {
      setId(recipe.id);
      setName(recipe.name);
      setBaseUrl(recipe.base_url);
      setFeedUrl(recipe.feed_url ?? '');
      setCategory(recipe.category);
      setCountry(recipe.country);
      setMode(recipe.mode);
      setRateLimitMs(String(recipe.rate_limit_ms));
      setRequiresJs(recipe.requires_js);
      setEnabled(recipe.enabled);
      setTitleSelector(recipe.selectors?.title ?? '');
      setContentSelector(recipe.selectors?.content ?? '');
    } else {
      setId('');
      setName('');
      setBaseUrl('');
      setFeedUrl('');
      setCategory('Technology');
      setCountry('US');
      setMode('rss');
      setRateLimitMs('1500');
      setRequiresJs(false);
      setEnabled(true);
      setTitleSelector('article h1');
      setContentSelector('article p');
    }
  }, [open, recipe]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const resolvedId = (id.trim() || slugifyId(name)).trim();
    if (!resolvedId) {
      setValidationError('Recipe ID or name is required.');
      return;
    }
    if (!name.trim()) {
      setValidationError('Display name is required.');
      return;
    }
    if (!baseUrl.trim()) {
      setValidationError('Base URL is required.');
      return;
    }
    const parsedRate = Number.parseInt(rateLimitMs, 10);
    if (Number.isNaN(parsedRate) || parsedRate < 0) {
      setValidationError('Rate limit must be a non-negative integer (ms).');
      return;
    }

    setValidationError(null);
    onSave({
      id: resolvedId,
      name: name.trim(),
      base_url: baseUrl.trim(),
      feed_url: feedUrl.trim() || null,
      category: category.trim() || 'General',
      country: country.trim().toUpperCase() || 'GLOBAL',
      mode,
      requires_js: requiresJs,
      enabled,
      rate_limit_ms: parsedRate,
      selectors:
        titleSelector.trim() || contentSelector.trim()
          ? {
              title: titleSelector.trim() || undefined,
              content: contentSelector.trim() || undefined,
            }
          : undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit recipe: ${recipe?.name}` : 'New source recipe'}
      description="Recipes are persisted by the engine as YAML definitions and hot-reloaded automatically."
      footer={
        <>
          <div>
            {isEditing && recipe && onDelete && (
              <Button
                variant="danger"
                size="sm"
                loading={deleting}
                onClick={() => onDelete(recipe.id)}
              >
                Delete recipe
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              onClick={handleSubmit}
            >
              {isEditing ? 'Save changes' : 'Create recipe'}
            </Button>
          </div>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {validationError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {validationError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Display name" htmlFor="recipe-name">
            <TextInput
              id="recipe-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!isEditing) setId(slugifyId(e.target.value));
              }}
              placeholder="e.g. Ars Technica"
              required
            />
          </Field>

          <Field
            label="Recipe ID"
            htmlFor="recipe-id"
            hint={isEditing ? 'Recipe ID cannot be renamed.' : 'Lowercase slug used by CLI and API.'}
          >
            <TextInput
              id="recipe-id"
              value={id}
              onChange={(e) => setId(e.target.value)}
              disabled={isEditing}
              placeholder="ars-technica"
              className="font-mono"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Base URL" htmlFor="recipe-base-url">
            <TextInput
              id="recipe-base-url"
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://arstechnica.com"
              className="font-mono text-xs"
              required
            />
          </Field>

          <Field label="Feed or entry URL" htmlFor="recipe-feed-url">
            <TextInput
              id="recipe-feed-url"
              type="url"
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              placeholder="https://arstechnica.com/feed/"
              className="font-mono text-xs"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Mode" htmlFor="recipe-mode">
            <Select
              id="recipe-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as RecipeMode)}
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {m.toUpperCase()}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Category" htmlFor="recipe-category">
            <TextInput
              id="recipe-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Technology"
            />
          </Field>

          <Field label="Country" htmlFor="recipe-country">
            <TextInput
              id="recipe-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="US"
              maxLength={6}
            />
          </Field>

          <Field label="Rate limit (ms)" htmlFor="recipe-rate">
            <TextInput
              id="recipe-rate"
              type="number"
              min={0}
              step={100}
              value={rateLimitMs}
              onChange={(e) => setRateLimitMs(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border-subtle)]">
          <Field label="Title CSS selector (optional)" htmlFor="selector-title">
            <TextInput
              id="selector-title"
              value={titleSelector}
              onChange={(e) => setTitleSelector(e.target.value)}
              placeholder="article h1"
              className="font-mono text-xs"
            />
          </Field>

          <Field label="Content CSS selector (optional)" htmlFor="selector-content">
            <TextInput
              id="selector-content"
              value={contentSelector}
              onChange={(e) => setContentSelector(e.target.value)}
              placeholder="article .post-content"
              className="font-mono text-xs"
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-slate-700 dark:text-slate-300 ascii:text-xs ascii:text-[var(--ascii-ink)]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={requiresJs}
              onChange={(e) => setRequiresJs(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 ascii:accent-[var(--ascii-accent)]"
            />
            <span>Requires headless JS rendering</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 ascii:accent-[var(--ascii-accent)]"
            />
            <span>Enabled for scheduled daemon runs</span>
          </label>
        </div>
      </form>
    </Modal>
  );
}
