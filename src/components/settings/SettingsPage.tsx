import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { Check, FolderOpen, RotateCw, Save, ShieldCheck } from 'lucide-react';
import {
  useEngine,
  useHostSettings,
  useRestartEngine,
  useSaveHostSettings,
} from '../../hooks/engine';
import { useDesktopUpdater } from '../../hooks/useDesktopUpdater';
import { usePreferences } from '../../hooks/usePreferences';
import { useToast } from '../../hooks/useToast';
import { ASCII_PALETTES } from '../../lib/asciiPalettes';
import { isTauriRuntime, openDataDir } from '../../lib/tauri';
import type { AsciiPalette, ThemeMode } from '../../types/settings';
import { Button, ErrorBanner, Field, PageHeader, Textarea, TextInput } from '../ui';
import { ProxyHealthTable } from './ProxyHealthTable';

const THEME_MODES: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'ascii', label: 'Full ASCII' },
];

export function SettingsPage() {
  const { base, setCustomBase } = useEngine();
  const { preferences, isAscii, setTheme, setAsciiPalette } = usePreferences();
  const { notify } = useToast();
  const settingsQuery = useHostSettings();
  const saveMutation = useSaveHostSettings();
  const restartMutation = useRestartEngine();
  const updater = useDesktopUpdater();

  const [proxiesText, setProxiesText] = useState('');
  const [workers, setWorkers] = useState('4');
  const [intervalSec, setIntervalSec] = useState('900');
  const [threadsToken, setThreadsToken] = useState('');
  const [instagramToken, setInstagramToken] = useState('');
  const [engineUrlInput, setEngineUrlInput] = useState(base);

  useEffect(() => {
    const data = settingsQuery.data;
    if (!data) return;
    setProxiesText(data.proxies.join('\n'));
    setWorkers(String(data.workers));
    setIntervalSec(String(data.scrape_interval_seconds));
  }, [settingsQuery.data]);

  useEffect(() => {
    setEngineUrlInput(base);
  }, [base]);

  const handleSaveSettings = (event: FormEvent) => {
    event.preventDefault();
    const parsedProxies = proxiesText
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    const parsedWorkers = Math.max(1, Math.min(32, Number.parseInt(workers, 10) || 1));
    const parsedInterval = Math.max(30, Number.parseInt(intervalSec, 10) || 300);

    saveMutation.mutate(
      {
        proxies: parsedProxies,
        workers: parsedWorkers,
        scrape_interval_seconds: parsedInterval,
        threads_token: threadsToken.trim() || undefined,
        instagram_token: instagramToken.trim() || undefined,
      },
      {
        onSuccess: () => {
          setThreadsToken('');
          setInstagramToken('');
          notify({
            tone: 'success',
            title: 'Settings saved',
            description: 'Restart the engine to apply updated startup flags and tokens.',
          });
        },
        onError: (err) => {
          notify({
            tone: 'error',
            title: 'Failed to save settings',
            description: err.message,
          });
        },
      },
    );
  };

  const handleClearToken = (channel: 'threads' | 'instagram') => {
    const current = settingsQuery.data;
    if (!current) return;
    saveMutation.mutate(
      {
        proxies: current.proxies,
        workers: current.workers,
        scrape_interval_seconds: current.scrape_interval_seconds,
        clear_threads_token: channel === 'threads',
        clear_instagram_token: channel === 'instagram',
      },
      {
        onSuccess: () => {
          notify({
            tone: 'info',
            title: `${channel === 'threads' ? 'Threads' : 'Instagram'} token removed`,
            description: 'Cleared from keychain store.',
          });
        },
      },
    );
  };

  const handleRestartEngine = () => {
    restartMutation.mutate(undefined, {
      onSuccess: () => {
        notify({
          tone: 'success',
          title: 'Engine restarted',
          description: 'Daemon respawned with current settings.',
        });
      },
      onError: (err) => {
        notify({
          tone: 'error',
          title: 'Restart failed',
          description: err.message,
        });
      },
    });
  };

  const handleOpenDataDir = async () => {
    const result = await openDataDir();
    notify({
      tone: result.opened ? 'success' : 'info',
      title: result.opened ? 'Data folder opened' : 'Desktop action',
      description: result.message,
    });
  };

  const handleApplyEngineUrl = (event: FormEvent) => {
    event.preventDefault();
    setCustomBase(engineUrlInput);
    notify({
      tone: 'info',
      title: 'Engine endpoint updated',
      description: engineUrlInput.trim() || 'Using built-in local engine daemon.',
    });
  };

  const handleThemePick = (mode: ThemeMode, event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTheme(mode, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const handlePalettePick = (palette: AsciiPalette, event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (preferences.theme !== 'ascii') {
      setAsciiPalette(palette);
      setTheme('ascii', {
        x: Math.round(rect.left + rect.width / 2),
        y: Math.round(rect.top + rect.height / 2),
      });
      return;
    }
    setAsciiPalette(palette, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const data = settingsQuery.data;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings"
        description="Monitor proxy pool health, customize appearance, and configure engine startup parameters."
        actions={
          <Button
            variant="secondary"
            size="sm"
            loading={restartMutation.isPending}
            onClick={handleRestartEngine}
            icon={<RotateCw className="h-3.5 w-3.5" />}
          >
            Restart engine
          </Button>
        }
      />

      {/* Appearance & ASCII Palette Preferences */}
      <section
        data-ascii-surface="card"
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
              Appearance & ASCII palette
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
              Choose Light, Dark, or Full ASCII mode. Full ASCII defaults to Deep Dark Monochrome
              and can be customized to your preferred terminal palette.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-950 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)]">
            {THEME_MODES.map((m) => {
              const active = preferences.theme === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => handleThemePick(m.id, e)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ascii:rounded-none ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100 ascii:bg-[var(--ascii-accent)] ascii:text-[var(--ascii-accent-ink)]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 ascii:text-[var(--ascii-ink)] ascii:hover:text-[var(--ascii-ink-strong)]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ASCII_PALETTES.map((palette) => {
            const active = preferences.asciiPalette === palette.id;
            return (
              <button
                key={palette.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => handlePalettePick(palette.id, e)}
                className={`flex flex-col items-start gap-2 border p-3.5 text-left transition-colors cursor-pointer ${
                  isAscii
                    ? active
                      ? 'border-[var(--ascii-accent)] bg-[var(--ascii-accent-soft)]'
                      : 'border-dashed border-[var(--ascii-border-subtle)] bg-[var(--ascii-bg)] hover:border-[var(--ascii-border)]'
                    : active
                      ? 'rounded-xl border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/35'
                      : 'rounded-xl border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className="flex h-6 w-10 items-center justify-center border font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: palette.bg,
                      color: palette.accent,
                      borderColor: palette.border,
                    }}
                  >
                    &gt;_
                  </span>
                  {active &&
                    (isAscii ? (
                      <span className="font-mono text-xs text-[var(--ascii-ink-strong)]">[*]</span>
                    ) : (
                      <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    ))}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
                    {palette.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                    {palette.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
            Proxy pool health
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
            Live status reported by <code className="font-mono">GET /api/v1/proxies</code> every 10
            seconds.
          </p>
        </div>
        <ProxyHealthTable />
      </section>

      {settingsQuery.isError && (
        <ErrorBanner
          title="Could not load host settings"
          message={settingsQuery.error.message}
          onRetry={() => void settingsQuery.refetch()}
        />
      )}

      <form
        onSubmit={handleSaveSettings}
        data-ascii-surface="card"
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
            Engine daemon parameters
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
            Stored in app settings and passed to <code className="font-mono">eay-scraper</code> on
            spawn. Restart the engine after saving.
          </p>
        </div>

        <Field
          label="Proxy URLs (--proxy)"
          htmlFor="settings-proxies"
          hint="One proxy per line (http://, https://, or socks5://)."
        >
          <Textarea
            id="settings-proxies"
            rows={3}
            value={proxiesText}
            onChange={(e) => setProxiesText(e.target.value)}
            placeholder="http://proxy-eu-1.internal:8080&#10;socks5://proxy-us-2.internal:1080"
            className="font-mono text-xs"
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Concurrent workers (--workers)"
            htmlFor="settings-workers"
            hint="Number of concurrent scrape workers (1–32)."
          >
            <TextInput
              id="settings-workers"
              type="number"
              min={1}
              max={32}
              value={workers}
              onChange={(e) => setWorkers(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>

          <Field
            label="Scrape interval in seconds (daemon --interval)"
            htmlFor="settings-interval"
            hint="Cadence between scheduled provider sweeps (minimum 30s)."
          >
            <TextInput
              id="settings-interval"
              type="number"
              min={30}
              step={30}
              value={intervalSec}
              onChange={(e) => setIntervalSec(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>
        </div>

        <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border-subtle)]">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]" />
            <div>
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 ascii:text-[var(--ascii-ink-strong)]">
                Channel access tokens
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
                Stored in the OS keychain and passed via environment variables at spawn — never
                saved in browser storage.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Threads token (EAY_THREADS_TOKEN)"
              htmlFor="settings-threads-token"
              hint={
                data?.threads_token_set
                  ? 'Status: Set in keychain. Enter a new value to rotate.'
                  : 'Status: Not set.'
              }
            >
              <div className="flex items-center gap-2">
                <TextInput
                  id="settings-threads-token"
                  type="password"
                  autoComplete="off"
                  value={threadsToken}
                  onChange={(e) => setThreadsToken(e.target.value)}
                  placeholder={data?.threads_token_set ? '••••••••••••••••' : 'Enter token'}
                />
                {data?.threads_token_set && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleClearToken('threads')}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </Field>

            <Field
              label="Instagram token (EAY_INSTAGRAM_TOKEN)"
              htmlFor="settings-instagram-token"
              hint={
                data?.instagram_token_set
                  ? 'Status: Set in keychain. Enter a new value to rotate.'
                  : 'Status: Not set.'
              }
            >
              <div className="flex items-center gap-2">
                <TextInput
                  id="settings-instagram-token"
                  type="password"
                  autoComplete="off"
                  value={instagramToken}
                  onChange={(e) => setInstagramToken(e.target.value)}
                  placeholder={data?.instagram_token_set ? '••••••••••••••••' : 'Enter token'}
                />
                {data?.instagram_token_set && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleClearToken('instagram')}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </Field>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border-subtle)]">
          <Button
            type="submit"
            variant="primary"
            loading={saveMutation.isPending}
            icon={<Save className="h-3.5 w-3.5" />}
          >
            Save settings
          </Button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div
          data-ascii-surface="card"
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
            Data directory & desktop shell
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
            SQLite database and user recipe YAML files live inside the app data folder.
          </p>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:text-[var(--ascii-ink-strong)] truncate">
            {data?.data_dir ?? '~/.local/share/eay-scrapy'}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleOpenDataDir()}
              icon={<FolderOpen className="h-3.5 w-3.5" />}
            >
              Open data folder
            </Button>
            <Button
              variant="ghost"
              size="sm"
              loading={updater.state === 'checking'}
              onClick={() => void updater.checkForUpdates()}
            >
              Check for updates
            </Button>
          </div>
          {updater.message && (
            <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
              {updater.message}
            </p>
          )}
        </div>

        {!isTauriRuntime() && (
          <form
            onSubmit={handleApplyEngineUrl}
            data-ascii-surface="card"
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
              Browser engine endpoint
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]">
              Leave blank to use the built-in local daemon, or enter a local{' '}
              <code className="font-mono">eay-scraper</code> daemon URL (e.g.{' '}
              <code className="font-mono">http://127.0.0.1:8089</code>).
            </p>
            <TextInput
              value={engineUrlInput}
              onChange={(e) => setEngineUrlInput(e.target.value)}
              placeholder="http://127.0.0.1:8089 (blank = built-in daemon)"
              aria-label="Engine base URL"
              className="font-mono text-xs"
            />
            <div className="flex items-center gap-2 pt-1">
              <Button type="submit" variant="secondary" size="sm">
                Connect
              </Button>
              {base && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEngineUrlInput('');
                    setCustomBase('');
                  }}
                >
                  Reset to default
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
