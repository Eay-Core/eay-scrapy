import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Menu, Search } from 'lucide-react';
import { useEngine } from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';
import { CommandPalette } from '../experience/CommandPalette';
import { ErrorBanner, ToastViewport } from '../ui';
import { Sidebar } from './Sidebar';
import { StatusBar } from './StatusBar';

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const { status, error, reconnect } = useEngine();
  const { isAscii, showSplash } = usePreferences();

  const openCommandPalette = useCallback(() => {
    setMobileNavOpen(false);
    setCommandOpen(true);
  }, []);

  const closeCommandPalette = useCallback(() => {
    setCommandOpen(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (showSplash) return;
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSplash]);

  return (
    <div
      className={`relative flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 ascii:bg-[var(--ascii-bg)] ascii:text-[var(--ascii-ink)] ${
        isAscii ? 'ascii-scanlines' : ''
      }`}
    >
      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onOpenCommandPalette={openCommandPalette}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden dark:border-slate-800 dark:bg-slate-900 ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)]">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 ascii:rounded-none ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-strong)] cursor-pointer"
          >
            {isAscii ? '[=]' : <Menu className="h-5 w-5" />}
          </button>
          <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 ascii:font-mono ascii:text-[var(--ascii-ink-strong)]">
            {isAscii ? '[EAY_SCRAPY]' : 'EAY Scrapy'}
          </span>
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Open command palette"
            title="Command palette (Ctrl+K)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 ascii:rounded-none ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-strong)] cursor-pointer"
          >
            {isAscii ? '[^K]' : <Search className="h-4 w-4" />}
          </button>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1360px] px-6 py-6">
            {status === 'down' && (
              <div className="mb-5">
                <ErrorBanner
                  title="Engine unreachable"
                  message={
                    error ??
                    'Cannot connect to eay-scraper. Verify the daemon is running or check the Engine URL in Settings.'
                  }
                  onRetry={reconnect}
                />
              </div>
            )}
            {children}
          </div>
        </main>

        <StatusBar />
      </div>

      <CommandPalette open={commandOpen} onClose={closeCommandPalette} />
      <ToastViewport />
    </div>
  );
}
