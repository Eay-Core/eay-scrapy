import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Compass,
  CornerDownLeft,
  FileText,
  Globe,
  ListChecks,
  Moon,
  Palette,
  PanelLeft,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Rows3,
  Search,
  Settings,
  Sun,
  Terminal,
  Wifi,
} from 'lucide-react';
import {
  engineKey,
  useDeadJobs,
  useEngine,
  useRecipes,
  useReloadRecipes,
  useRetryDeadJob,
  useScrapeProvider,
  useScrapeUrl,
  useStartCrawl,
} from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';
import { useToast } from '../../hooks/useToast';
import { ASCII_PALETTES } from '../../lib/asciiPalettes';
import { extractHostname } from '../../lib/format';
import type { AsciiPalette, ThemeMode } from '../../types/settings';

type CommandGroup =
  | 'Quick run'
  | 'Navigation'
  | 'Scraper actions'
  | 'Run source recipe'
  | 'Workspace & theme';

const GROUP_ORDER: CommandGroup[] = [
  'Quick run',
  'Navigation',
  'Scraper actions',
  'Run source recipe',
  'Workspace & theme',
];

interface CommandItem {
  id: string;
  group: CommandGroup;
  label: string;
  description: string;
  asciiTag: string;
  icon: ComponentType<{ className?: string }>;
  keywords: string[];
  shortcut?: string;
  meta?: string;
  searchOnly?: boolean;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

function parseHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function scoreCommand(item: CommandItem, query: string): number {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return item.searchOnly ? -1 : 1;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const label = item.label.toLowerCase();
  const description = item.description.toLowerCase();
  const group = item.group.toLowerCase();
  const haystack = `${label} ${description} ${group} ${item.keywords.join(' ').toLowerCase()}`;

  for (const token of tokens) {
    if (!haystack.includes(token)) return -1;
  }

  let score = 10;
  if (label === trimmed) score += 100;
  else if (label.startsWith(trimmed)) score += 60;
  else if (label.includes(trimmed)) score += 35;

  for (const token of tokens) {
    if (label.startsWith(token)) score += 20;
    else if (label.includes(token)) score += 10;
    else if (item.keywords.some((kw) => kw.toLowerCase().startsWith(token))) score += 8;
  }

  return score;
}

function CommandPaletteDialog({
  sessionId,
  onClose,
}: {
  sessionId: number;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const { base, status, reconnect } = useEngine();
  const {
    preferences,
    isAscii,
    setTheme,
    setAsciiPalette,
    setDensity,
    toggleSidebar,
    openIntro,
  } = usePreferences();
  const { notify } = useToast();

  const recipesQuery = useRecipes();
  const deadJobsQuery = useDeadJobs();
  const reloadRecipesMutation = useReloadRecipes();
  const scrapeProviderMutation = useScrapeProvider();
  const scrapeUrlMutation = useScrapeUrl();
  const startCrawlMutation = useStartCrawl();
  const retryDeadJobMutation = useRetryDeadJob();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setQuery('');
    setActiveIndex(0);
    inputRef.current?.focus();
  }, [sessionId]);

  const centerOrigin = useCallback(() => {
    if (typeof window === 'undefined') return undefined;
    return {
      x: Math.round(window.innerWidth / 2),
      y: Math.round(window.innerHeight * 0.28),
    };
  }, []);

  const handleReloadRecipes = useCallback(() => {
    onClose();
    reloadRecipesMutation.mutate(undefined, {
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
  }, [notify, onClose, reloadRecipesMutation]);

  const handleScrapeProvider = useCallback(
    (providerId: string, providerName: string) => {
      onClose();
      scrapeProviderMutation.mutate(providerId, {
        onSuccess: (res) => {
          notify({
            tone: res.status === 'queued' ? 'success' : 'info',
            title:
              res.status === 'queued' ? `Queued ${providerName}` : `Already queued: ${providerName}`,
            description: `Job ${res.job_id}`,
          });
        },
        onError: (err) => {
          notify({
            tone: 'error',
            title: `Failed to queue ${providerName}`,
            description: err.message,
          });
        },
      });
    },
    [notify, onClose, scrapeProviderMutation],
  );

  const handleQuickScrapeUrl = useCallback(
    (url: string) => {
      onClose();
      notify({
        tone: 'info',
        title: 'Extracting URL',
        description: url,
      });
      scrapeUrlMutation.mutate(
        { url },
        {
          onSuccess: (article) => {
            notify({
              tone: 'success',
              title: 'Article extracted',
              description: article.title,
            });
            navigate('/articles');
          },
          onError: (err) => {
            notify({
              tone: 'error',
              title: 'Scrape failed',
              description: err.message,
            });
          },
        },
      );
    },
    [navigate, notify, onClose, scrapeUrlMutation],
  );

  const handleQuickCrawlUrl = useCallback(
    (target: string) => {
      onClose();
      startCrawlMutation.mutate(
        { target, max_depth: 2, max_pages: 40 },
        {
          onSuccess: (res) => {
            notify({
              tone: 'success',
              title: 'Domain crawl queued',
              description: `Job ${res.job_id} · depth 2 · max 40 pages`,
            });
            navigate('/queue');
          },
          onError: (err) => {
            notify({
              tone: 'error',
              title: 'Could not enqueue crawl',
              description: err.message,
            });
          },
        },
      );
    },
    [navigate, notify, onClose, startCrawlMutation],
  );

  const handleRetryAllDead = useCallback(() => {
    const deadJobs = deadJobsQuery.data ?? [];
    if (deadJobs.length === 0) return;
    onClose();

    Promise.allSettled(deadJobs.map((job) => retryDeadJobMutation.mutateAsync(job.id))).then(
      (results) => {
        const succeeded = results.filter((r) => r.status === 'fulfilled').length;
        const failed = results.length - succeeded;
        if (succeeded > 0) {
          notify({
            tone: failed === 0 ? 'success' : 'info',
            title: `Requeued ${succeeded} dead-letter ${succeeded === 1 ? 'job' : 'jobs'}`,
            description:
              failed > 0 ? `${failed} could not be retried.` : 'Returned to the pending queue.',
          });
        } else {
          notify({
            tone: 'error',
            title: 'Retry failed',
            description: 'Could not requeue dead-letter jobs.',
          });
        }
      },
    );
  }, [deadJobsQuery.data, notify, onClose, retryDeadJobMutation]);

  const handleRefreshTelemetry = useCallback(() => {
    onClose();
    void queryClient.invalidateQueries({ queryKey: engineKey(base, 'health') });
    void queryClient.invalidateQueries({ queryKey: engineKey(base, 'queue') });
    void queryClient.invalidateQueries({ queryKey: engineKey(base, 'queue', 'dead') });
    void queryClient.invalidateQueries({ queryKey: engineKey(base, 'recipes') });
    notify({
      tone: 'info',
      title: 'Telemetry refreshed',
      description: 'Queue stats, health status, and recipes synchronized.',
    });
  }, [base, notify, onClose, queryClient]);

  const detectedUrl = useMemo(() => parseHttpUrl(query), [query]);
  const recipes = recipesQuery.data ?? [];
  const deadJobs = deadJobsQuery.data ?? [];

  const allCommands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];

    if (detectedUrl) {
      items.push(
        {
          id: 'quick-scrape-url',
          group: 'Quick run',
          label: `Scrape URL now`,
          description: detectedUrl,
          asciiTag: 'URL',
          icon: Globe,
          keywords: ['scrape', 'url', 'extract', detectedUrl],
          meta: 'Inline',
          onSelect: () => handleQuickScrapeUrl(detectedUrl),
        },
        {
          id: 'quick-crawl-url',
          group: 'Quick run',
          label: `Start domain crawl`,
          description: `${detectedUrl} · depth 2 · max 40 pages`,
          asciiTag: 'CRW',
          icon: Compass,
          keywords: ['crawl', 'domain', 'spider', detectedUrl],
          meta: 'Background',
          onSelect: () => handleQuickCrawlUrl(detectedUrl),
        },
      );
    }

    // Navigation commands
    items.push(
      {
        id: 'nav-articles',
        group: 'Navigation',
        label: 'Go to Articles',
        description: 'Browse, search, and inspect extracted content',
        asciiTag: 'ART',
        icon: FileText,
        keywords: ['articles', 'library', 'content', 'browse', 'read', 'search'],
        meta: location.pathname === '/articles' ? 'Current' : '/articles',
        onSelect: () => {
          onClose();
          navigate('/articles');
        },
      },
      {
        id: 'nav-sources',
        group: 'Navigation',
        label: 'Go to Sources',
        description: 'Manage YAML scraper recipes and provider runs',
        asciiTag: 'SRC',
        icon: Radio,
        keywords: ['sources', 'recipes', 'providers', 'yaml', 'feeds'],
        meta: location.pathname === '/sources' ? 'Current' : '/sources',
        onSelect: () => {
          onClose();
          navigate('/sources');
        },
      },
      {
        id: 'nav-scrape-url',
        group: 'Navigation',
        label: 'Go to Scrape — Single URL',
        description: 'Extract one page inline with optional JS rendering',
        asciiTag: 'SCR',
        icon: Globe,
        keywords: ['scrape', 'url', 'single', 'extract', 'fetch'],
        meta: '/scrape',
        onSelect: () => {
          onClose();
          navigate('/scrape?mode=url&focus=1');
        },
      },
      {
        id: 'nav-scrape-crawl',
        group: 'Navigation',
        label: 'Go to Scrape — Domain Crawl',
        description: 'Configure and enqueue a bounded multi-page crawl',
        asciiTag: 'CRW',
        icon: Compass,
        keywords: ['crawl', 'domain', 'spider', 'multi-page', 'depth'],
        meta: '/scrape?mode=crawl',
        onSelect: () => {
          onClose();
          navigate('/scrape?mode=crawl&focus=1');
        },
      },
      {
        id: 'nav-queue',
        group: 'Navigation',
        label: 'Go to Queue',
        description: 'Monitor pending, leased, completed, and dead-letter jobs',
        asciiTag: 'QUE',
        icon: ListChecks,
        keywords: ['queue', 'workers', 'jobs', 'dead', 'pending', 'status'],
        meta: deadJobs.length > 0 ? `${deadJobs.length} dead` : '/queue',
        onSelect: () => {
          onClose();
          navigate('/queue');
        },
      },
      {
        id: 'nav-settings',
        group: 'Navigation',
        label: 'Go to Settings',
        description: 'Engine URL, proxy health, host concurrency, and appearance',
        asciiTag: 'CFG',
        icon: Settings,
        keywords: ['settings', 'config', 'proxy', 'proxies', 'host', 'appearance', 'engine'],
        meta: location.pathname === '/settings' ? 'Current' : '/settings',
        onSelect: () => {
          onClose();
          navigate('/settings');
        },
      },
    );

    // Scraper Actions
    items.push(
      {
        id: 'action-reload-recipes',
        group: 'Scraper actions',
        label: 'Reload recipes from disk',
        description: 'Hot-reload YAML provider definitions via POST /api/v1/recipes/reload',
        asciiTag: 'RLD',
        icon: RefreshCw,
        keywords: ['reload', 'recipes', 'yaml', 'disk', 'sync', 'refresh'],
        onSelect: handleReloadRecipes,
      },
      {
        id: 'action-new-recipe',
        group: 'Scraper actions',
        label: 'Create new source recipe',
        description: 'Open the recipe editor to configure selectors or RSS feeds',
        asciiTag: 'NEW',
        icon: Plus,
        keywords: ['new', 'create', 'add', 'recipe', 'source', 'provider'],
        onSelect: () => {
          onClose();
          navigate('/sources?new=1');
        },
      },
    );

    if (deadJobs.length > 0) {
      items.push({
        id: 'action-retry-dead',
        group: 'Scraper actions',
        label: `Retry all dead-letter jobs (${deadJobs.length})`,
        description: 'Requeue failed jobs back into the active worker queue',
        asciiTag: 'RTY',
        icon: RotateCcw,
        keywords: ['retry', 'dead', 'failed', 'requeue', 'jobs', 'error'],
        meta: `${deadJobs.length} failed`,
        onSelect: handleRetryAllDead,
      });
    }

    items.push({
      id: 'action-refresh-telemetry',
      group: 'Scraper actions',
      label: 'Refresh queue & health telemetry',
      description: 'Re-fetch engine health, queue counts, dead letters, and recipes',
      asciiTag: 'SYN',
      icon: RefreshCw,
      keywords: ['refresh', 'telemetry', 'health', 'queue', 'poll', 'sync'],
      onSelect: handleRefreshTelemetry,
    });

    if (status !== 'ready') {
      items.push({
        id: 'action-reconnect-engine',
        group: 'Scraper actions',
        label: 'Reconnect to engine',
        description: 'Retry health handshake with the eay-scraper daemon',
        asciiTag: 'CON',
        icon: Wifi,
        keywords: ['reconnect', 'engine', 'offline', 'connect', 'daemon'],
        onSelect: () => {
          onClose();
          reconnect();
        },
      });
    }

    // Dynamic source recipe triggers
    const sortedRecipes = [...recipes].sort((a, b) => Number(b.enabled) - Number(a.enabled));
    sortedRecipes.forEach((recipe, index) => {
      items.push({
        id: `scrape-recipe-${recipe.id}`,
        group: 'Run source recipe',
        label: `Scrape ${recipe.name}`,
        description: `${recipe.id} · ${extractHostname(recipe.base_url)} · ${recipe.mode}`,
        asciiTag: 'RUN',
        icon: Play,
        keywords: [
          'scrape',
          'run',
          'source',
          'provider',
          'recipe',
          recipe.name,
          recipe.id,
          recipe.category,
          recipe.country,
          recipe.mode,
        ],
        meta: recipe.enabled ? 'Queue run' : 'Paused',
        searchOnly: index >= 5,
        onSelect: () => handleScrapeProvider(recipe.id, recipe.name),
      });
    });

    // Workspace & Theme commands
    const themes: { id: ThemeMode; label: string; desc: string; icon: typeof Sun }[] = [
      { id: 'light', label: 'Switch to Light theme', desc: 'Crisp high-contrast light dashboard', icon: Sun },
      { id: 'dark', label: 'Switch to Dark theme', desc: 'Low-glare dark slate dashboard', icon: Moon },
      {
        id: 'ascii',
        label: 'Switch to Full ASCII theme',
        desc: 'Monospace terminal UI with customizable palette',
        icon: Terminal,
      },
    ];

    themes.forEach((t) => {
      items.push({
        id: `theme-${t.id}`,
        group: 'Workspace & theme',
        label: t.label,
        description: t.desc,
        asciiTag: 'THM',
        icon: t.icon,
        keywords: ['theme', 'mode', 'appearance', t.id, t.label],
        meta: preferences.theme === t.id ? 'Active' : undefined,
        onSelect: () => {
          onClose();
          setTheme(t.id, centerOrigin());
        },
      });
    });

    ASCII_PALETTES.forEach((pal) => {
      items.push({
        id: `ascii-palette-${pal.id}`,
        group: 'Workspace & theme',
        label: `ASCII palette: ${pal.label}`,
        description: pal.description,
        asciiTag: 'PAL',
        icon: Palette,
        keywords: ['ascii', 'palette', 'color', 'monochrome', 'theme', pal.id, pal.label],
        meta:
          preferences.theme === 'ascii' && preferences.asciiPalette === pal.id ? 'Active' : undefined,
        searchOnly: !isAscii,
        onSelect: () => {
          onClose();
          if (preferences.theme !== 'ascii') {
            setAsciiPalette(pal.id);
            setTheme('ascii', centerOrigin());
          } else {
            setAsciiPalette(pal.id as AsciiPalette, centerOrigin());
          }
        },
      });
    });

    items.push(
      {
        id: 'workspace-toggle-sidebar',
        group: 'Workspace & theme',
        label: preferences.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar to mini',
        description: 'Switch between compact icon rail and full navigation panel',
        asciiTag: 'NAV',
        icon: PanelLeft,
        keywords: ['sidebar', 'collapse', 'mini', 'expand', 'navigation', 'rail'],
        shortcut: 'Ctrl+B',
        onSelect: () => {
          onClose();
          toggleSidebar();
        },
      },
      {
        id: 'workspace-toggle-density',
        group: 'Workspace & theme',
        label:
          preferences.density === 'comfortable'
            ? 'Switch tables to Compact density'
            : 'Switch tables to Comfortable density',
        description: 'Adjust row height across Articles, Sources, and Queue tables',
        asciiTag: 'DEN',
        icon: Rows3,
        keywords: ['density', 'compact', 'comfortable', 'table', 'rows'],
        meta: preferences.density,
        onSelect: () => {
          onClose();
          const next = preferences.density === 'comfortable' ? 'compact' : 'comfortable';
          setDensity(next);
          notify({
            tone: 'info',
            title: `Table density set to ${next}`,
          });
        },
      },
      {
        id: 'workspace-open-guide',
        group: 'Workspace & theme',
        label: 'Open interactive guide',
        description: 'Walk through EAY Scrapy architecture, modes, and workflows',
        asciiTag: 'HLP',
        icon: BookOpen,
        keywords: ['guide', 'intro', 'help', 'walkthrough', 'tour', 'onboarding'],
        onSelect: () => {
          onClose();
          openIntro();
        },
      },
    );

    return items;
  }, [
    centerOrigin,
    deadJobs.length,
    detectedUrl,
    handleQuickCrawlUrl,
    handleQuickScrapeUrl,
    handleRefreshTelemetry,
    handleReloadRecipes,
    handleRetryAllDead,
    handleScrapeProvider,
    isAscii,
    location.pathname,
    navigate,
    notify,
    onClose,
    openIntro,
    preferences.asciiPalette,
    preferences.density,
    preferences.sidebarCollapsed,
    preferences.theme,
    recipes,
    reconnect,
    setAsciiPalette,
    setDensity,
    setTheme,
    status,
    toggleSidebar,
  ]);

  const filteredItems = useMemo(() => {
    const scored = allCommands
      .map((item) => ({
        item,
        score: detectedUrl && item.group === 'Quick run' ? 1000 : scoreCommand(item, query),
      }))
      .filter((entry) => entry.score >= 0);

    if (query.trim()) {
      scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return GROUP_ORDER.indexOf(a.item.group) - GROUP_ORDER.indexOf(b.item.group);
      });
    }

    return scored.map((entry) => entry.item);
  }, [allCommands, detectedUrl, query]);

  const groupedSections = useMemo(() => {
    const map = new Map<CommandGroup, CommandItem[]>();
    for (const group of GROUP_ORDER) {
      map.set(group, []);
    }
    for (const item of filteredItems) {
      map.get(item.group)?.push(item);
    }
    return GROUP_ORDER.map((group) => ({
      group,
      items: map.get(group) ?? [],
    })).filter((section) => section.items.length > 0);
  }, [filteredItems]);

  const flatOrderedItems = useMemo(
    () => groupedSections.flatMap((section) => section.items),
    [groupedSections],
  );

  const safeActiveIndex =
    flatOrderedItems.length === 0 ? 0 : Math.min(activeIndex, flatOrderedItems.length - 1);
  const activeItem = flatOrderedItems[safeActiveIndex];

  useEffect(() => {
    if (!activeItem) return;
    const node = optionRefs.current[activeItem.id];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [activeItem]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }

    if (flatOrderedItems.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatOrderedItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatOrderedItems.length) % flatOrderedItems.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(flatOrderedItems.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      activeItem?.onSelect();
    }
  };

  let runningIndex = -1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 px-4 pt-[12vh] pb-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: -6 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        data-ascii-surface="panel"
        className="flex max-h-[72vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)]"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border)]">
          {isAscii ? (
            <span
              aria-hidden="true"
              className="shrink-0 font-mono text-sm font-bold text-[var(--ascii-ink-strong)]"
            >
              &gt;
            </span>
          ) : (
            <Search
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
            />
          )}
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={activeItem ? `cmd-opt-${activeItem.id}` : undefined}
            aria-label="Search commands or paste a URL to scrape"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              isAscii
                ? 'Type a command, source name, or https:// URL...'
                : 'Jump to section, run a source, or paste a URL to scrape...'
            }
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500 ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-strong)] ascii:placeholder:text-[var(--ascii-ink-faint)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="shrink-0 text-xs text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 ascii:font-mono ascii:text-[var(--ascii-ink-muted)] ascii:hover:text-[var(--ascii-ink-strong)] cursor-pointer"
            >
              {isAscii ? '[clr]' : 'Clear'}
            </button>
          )}
          <kbd className="hidden shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:text-[var(--ascii-ink-muted)]">
            {isAscii ? 'ESC' : 'Esc'}
          </kbd>
        </div>

        {/* Results List */}
        <div
          id="command-palette-list"
          role="listbox"
          aria-label="Available commands"
          className="min-h-0 flex-1 overflow-y-auto px-2 py-2"
        >
          {groupedSections.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-strong)]">
                No matching commands
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 ascii:font-mono ascii:text-[var(--ascii-ink-muted)]">
                Try searching for a page, a source recipe name, or paste an https:// URL to scrape.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {groupedSections.map((section) => (
                <div key={section.group} role="group" aria-label={section.group}>
                  <p className="px-2.5 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 ascii:font-mono ascii:text-[10px] ascii:text-[var(--ascii-ink-muted)]">
                    {isAscii ? `-- ${section.group.toUpperCase()} --` : section.group}
                  </p>
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      runningIndex += 1;
                      const itemIndex = runningIndex;
                      const isSelected = itemIndex === safeActiveIndex;
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            optionRefs.current[item.id] = el;
                          }}
                          id={`cmd-opt-${item.id}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setActiveIndex(itemIndex)}
                          onClick={item.onSelect}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-100 cursor-pointer ascii:rounded-none ${
                            isSelected
                              ? 'bg-blue-50 text-blue-900 dark:bg-blue-950/60 dark:text-blue-100 ascii:bg-[var(--ascii-accent)] ascii:text-[var(--ascii-accent-ink)]'
                              : 'text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800/70 ascii:text-[var(--ascii-ink)] ascii:hover:bg-[var(--ascii-hover)]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {isAscii ? (
                              <span
                                aria-hidden="true"
                                className={`shrink-0 font-mono text-[11px] font-semibold ${
                                  isSelected
                                    ? 'text-[var(--ascii-accent-ink)]'
                                    : 'text-[var(--ascii-ink-muted)]'
                                }`}
                              >
                                {isSelected ? `>[${item.asciiTag}]` : ` [${item.asciiTag}]`}
                              </span>
                            ) : (
                              <Icon
                                aria-hidden="true"
                                className={`h-4 w-4 shrink-0 ${
                                  isSelected
                                    ? 'text-blue-600 dark:text-blue-300'
                                    : 'text-slate-400 dark:text-slate-500'
                                }`}
                              />
                            )}
                            <div className="min-w-0">
                              <p
                                className={`truncate text-sm font-medium ascii:font-mono ascii:text-xs ${
                                  isSelected
                                    ? 'text-blue-950 dark:text-white ascii:text-[var(--ascii-accent-ink)]'
                                    : 'text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]'
                                }`}
                              >
                                {item.label}
                              </p>
                              <p
                                className={`truncate text-xs ascii:font-mono ascii:text-[11px] ${
                                  isSelected
                                    ? 'text-blue-700/80 dark:text-blue-200/80 ascii:text-[var(--ascii-accent-ink)] ascii:opacity-85'
                                    : 'text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]'
                                }`}
                              >
                                {item.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {item.meta && (
                              <span
                                className={`font-mono text-[11px] tabular-nums whitespace-nowrap ${
                                  isSelected
                                    ? 'text-blue-700 dark:text-blue-200 ascii:text-[var(--ascii-accent-ink)]'
                                    : 'text-slate-400 dark:text-slate-500 ascii:text-[var(--ascii-ink-muted)]'
                                }`}
                              >
                                {item.meta}
                              </span>
                            )}
                            {item.shortcut && (
                              <kbd
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap ascii:rounded-none ascii:border-dashed ${
                                  isSelected
                                    ? 'border-blue-200 bg-white/80 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200 ascii:border-[var(--ascii-accent-ink)] ascii:bg-transparent ascii:text-[var(--ascii-accent-ink)]'
                                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:text-[var(--ascii-ink-muted)]'
                                }`}
                              >
                                {item.shortcut}
                              </kbd>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Keyboard Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:font-mono ascii:text-[var(--ascii-ink-muted)]">
          <div className="flex items-center gap-3 whitespace-nowrap">
            <span className="inline-flex items-center gap-1">
              {isAscii ? (
                <span>[UP/DN] Navigate</span>
              ) : (
                <>
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  <span>Navigate</span>
                </>
              )}
            </span>
            <span aria-hidden="true">{isAscii ? '|' : '·'}</span>
            <span className="inline-flex items-center gap-1">
              {isAscii ? (
                <span>[ENT] Run</span>
              ) : (
                <>
                  <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                  <span>Run</span>
                </>
              )}
            </span>
          </div>

          <span className="font-mono tabular-nums whitespace-nowrap">
            {flatOrderedItems.length} {flatOrderedItems.length === 1 ? 'command' : 'commands'}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const sessionRef = useRef(0);
  const wasOpenRef = useRef(false);

  if (open && !wasOpenRef.current) {
    sessionRef.current += 1;
  }
  wasOpenRef.current = open;

  useEffect(() => {
    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (previousFocusRef.current && document.contains(previousFocusRef.current)) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <CommandPaletteDialog
          key="command-palette-dialog"
          sessionId={sessionRef.current}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}
