import { useEffect, type MouseEvent } from 'react';
import { NavLink, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  FileText,
  Globe,
  ListChecks,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Radio,
  Search,
  Settings,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';
import { useQueueStats } from '../../hooks/engine';
import { ASCII_PALETTES } from '../../lib/asciiPalettes';
import type { AsciiPalette, ThemeMode } from '../../types/settings';

const NAV_ITEMS = [
  { to: '/articles', label: 'Articles', asciiTag: 'ART', asciiMini: '[A]', icon: FileText },
  { to: '/sources', label: 'Sources', asciiTag: 'SRC', asciiMini: '[S]', icon: Radio },
  { to: '/scrape', label: 'Scrape', asciiTag: 'SCR', asciiMini: '[G]', icon: Globe },
  { to: '/queue', label: 'Queue', asciiTag: 'QUE', asciiMini: '[Q]', icon: ListChecks },
  { to: '/settings', label: 'Settings', asciiTag: 'CFG', asciiMini: '[C]', icon: Settings },
] as const;

const THEME_OPTIONS: { id: ThemeMode; label: string; short: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', short: 'L', icon: Sun },
  { id: 'dark', label: 'Dark', short: 'D', icon: Moon },
  { id: 'ascii', label: 'ASCII', short: 'A', icon: Terminal },
];

export interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenCommandPalette: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile, onOpenCommandPalette }: SidebarProps) {
  const {
    preferences,
    isAscii,
    setTheme,
    setAsciiPalette,
    cycleTheme,
    toggleSidebar,
    openIntro,
    replaySplash,
  } = usePreferences();
  const queueQuery = useQueueStats();
  const location = useLocation();

  const collapsed = preferences.sidebarCollapsed;
  const deadCount = queueQuery.data?.dead ?? 0;
  const activeCount = (queueQuery.data?.pending ?? 0) + (queueQuery.data?.leased ?? 0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSidebar]);

  const handleSelectTheme = (mode: ThemeMode, event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTheme(mode, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const handleSelectAsciiPalette = (
    palette: AsciiPalette,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setAsciiPalette(palette, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const handleCycleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    cycleTheme({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const renderNav = (isMini: boolean, isMobile = false) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand & Collapse Header */}
        <div
          className={`flex h-14 items-center border-b border-slate-200 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border)] ${
            isMini ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!isMini ? (
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100 ascii:font-mono ascii:text-sm ascii:text-[var(--ascii-ink-strong)]">
              {isAscii ? '[EAY_SCRAPY]' : 'EAY Scrapy'}
            </span>
          ) : (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Expand sidebar (Ctrl+B)"
              aria-label="Expand sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 ascii:rounded-none ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-strong)] ascii:hover:bg-[var(--ascii-hover)] cursor-pointer"
            >
              {isAscii ? '[>>]' : <PanelLeftOpen className="h-4 w-4" />}
            </button>
          )}

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 ascii:rounded-none ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-muted)] cursor-pointer"
            >
              {isAscii ? '[x]' : <X className="h-4 w-4" />}
            </button>
          ) : !isMini ? (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Collapse sidebar to mini (Ctrl+B)"
              aria-label="Collapse sidebar to mini"
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 ascii:rounded-none ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-muted)] ascii:hover:bg-[var(--ascii-hover)] ascii:hover:text-[var(--ascii-ink-strong)] cursor-pointer"
            >
              {isAscii ? '[<<]' : <PanelLeftClose className="h-4 w-4" />}
            </button>
          ) : null}
        </div>

        {/* Command Palette Trigger */}
        <div className={`pt-3 ${isMini ? 'px-2' : 'px-3'}`}>
          <button
            type="button"
            onClick={() => {
              if (isMobile) onCloseMobile();
              onOpenCommandPalette();
            }}
            title="Command palette (Ctrl+K)"
            aria-label="Open command palette"
            className={`group relative flex w-full items-center rounded-lg border border-slate-200 bg-slate-50/80 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:font-mono ascii:text-[var(--ascii-ink)] ascii:hover:bg-[var(--ascii-hover)] ascii:hover:text-[var(--ascii-ink-strong)] cursor-pointer ${
              isMini ? 'h-9 justify-center px-0' : 'justify-between gap-2 px-2.5 py-2'
            }`}
          >
            {isMini ? (
              <>
                {isAscii ? (
                  <span className="font-mono text-[11px] font-semibold">[^K]</span>
                ) : (
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-full z-50 ml-2.5 hidden rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap shadow-md group-hover:block dark:border-slate-700 dark:bg-slate-800 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)] ascii:font-mono ascii:text-[var(--ascii-ink-strong)]"
                >
                  Command palette (Ctrl+K)
                </span>
              </>
            ) : (
              <>
                <span className="flex min-w-0 items-center gap-2 truncate">
                  {!isAscii && <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  <span className="truncate">{isAscii ? '> Command...' : 'Commands...'}</span>
                </span>
                <kbd className="shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 ascii:rounded-none ascii:border-none ascii:bg-transparent ascii:px-0 ascii:text-[var(--ascii-ink-muted)]">
                  {isAscii ? '^K' : 'Ctrl+K'}
                </kbd>
              </>
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className={`space-y-1 py-3 ${isMini ? 'px-2' : 'px-3'}`}>
          {NAV_ITEMS.map(({ to, label, asciiTag, asciiMini, icon: Icon }) => {
            const isActive =
              location.pathname === to || (location.pathname === '/' && to === '/articles');
            return (
              <NavLink
                key={to}
                to={to}
                onClick={isMobile ? onCloseMobile : undefined}
                title={isMini ? label : undefined}
                className={`group relative flex items-center rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-blue-600 ascii:rounded-none ${
                  isMini ? 'h-10 justify-center px-0' : 'justify-between gap-2.5 px-3 py-2'
                } ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-300 ascii:text-[var(--ascii-accent-ink)]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100 ascii:text-[var(--ascii-ink)] ascii:hover:bg-[var(--ascii-hover)] ascii:hover:text-[var(--ascii-ink-strong)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId={isMobile ? 'sidebar-active-mobile' : 'sidebar-active-desktop'}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-blue-50 dark:bg-blue-950/60 ascii:rounded-none ascii:bg-[var(--ascii-accent)]"
                    aria-hidden="true"
                  />
                )}

                <span className="relative z-10 flex items-center gap-2.5">
                  {isAscii ? (
                    <span className="font-mono text-xs font-semibold">
                      {isMini ? asciiMini : isActive ? `> ${asciiTag}` : `  ${asciiTag}`}
                    </span>
                  ) : (
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}

                  {!isMini && (
                    <span className={isAscii ? 'font-mono text-xs' : ''}>{label}</span>
                  )}
                </span>

                {!isMini && to === '/queue' && (activeCount > 0 || deadCount > 0) && (
                  <span
                    className={`relative z-10 font-mono text-xs tabular-nums ${
                      isActive
                        ? 'text-blue-700 dark:text-blue-300 ascii:text-[var(--ascii-accent-ink)]'
                        : 'text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)]'
                    }`}
                  >
                    {activeCount > 0 ? activeCount : `${deadCount} dead`}
                  </span>
                )}

                {isMini && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full z-50 ml-2.5 hidden rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md group-hover:block dark:border-slate-700 dark:bg-slate-800 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)] ascii:font-mono ascii:text-[var(--ascii-ink-strong)]"
                  >
                    {label}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls: Theme Switcher + Custom ASCII Palette + Intro Guide + Splash */}
      <div
        className={`space-y-2.5 border-t border-slate-200 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border)] ${
          isMini ? 'p-2' : 'p-3'
        }`}
      >
        {isMini ? (
          <button
            type="button"
            onClick={handleCycleTheme}
            title={`Theme: ${preferences.theme} (click to cycle Light / Dark / ASCII)`}
            aria-label="Cycle theme mode"
            className="flex h-9 w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)] ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-strong)] cursor-pointer"
          >
            {isAscii ? (
              '[A]'
            ) : preferences.theme === 'dark' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>
        ) : (
          <div className="space-y-2">
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 ascii:font-mono ascii:text-[var(--ascii-ink-muted)]">
                {isAscii ? 'THEME MODE' : 'Theme'}
              </p>
              <div
                role="group"
                aria-label="Theme mode selector"
                className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-950/70 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-bg)]"
              >
                {THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = preferences.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={(e) => handleSelectTheme(opt.id, e)}
                      className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ascii:rounded-none ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100 ascii:bg-[var(--ascii-accent)] ascii:text-[var(--ascii-accent-ink)]'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 ascii:text-[var(--ascii-ink)] ascii:hover:text-[var(--ascii-ink-strong)]'
                      }`}
                    >
                      {!isAscii && <Icon className="h-3 w-3 shrink-0" />}
                      <span>{isAscii ? `[${opt.short}]` : opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick ASCII color palette selector shown when ASCII mode is active */}
            <AnimatePresence initial={false}>
              {isAscii && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-1.5 pt-0.5">
                    <p className="px-1 font-mono text-[10px] text-[var(--ascii-ink-muted)]">
                      ASCII PALETTE
                    </p>
                    <div
                      role="group"
                      aria-label="ASCII color palette"
                      className="grid grid-cols-5 gap-1"
                    >
                      {ASCII_PALETTES.map((palette) => {
                        const active = preferences.asciiPalette === palette.id;
                        return (
                          <button
                            key={palette.id}
                            type="button"
                            title={palette.label}
                            aria-label={`ASCII palette: ${palette.label}`}
                            aria-pressed={active}
                            onClick={(e) => handleSelectAsciiPalette(palette.id, e)}
                            className={`flex h-7 items-center justify-center border transition-transform cursor-pointer ${
                              active
                                ? 'border-[var(--ascii-accent)] bg-[var(--ascii-hover)]'
                                : 'border-dashed border-[var(--ascii-border-subtle)] hover:border-[var(--ascii-border)]'
                            }`}
                          >
                            <span
                              className="h-3 w-3 border border-black/30"
                              style={{
                                backgroundColor: palette.bg,
                                boxShadow: `inset 0 0 0 2px ${palette.swatch}`,
                              }}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Intro Guide & Replay Splash triggers */}
        <div className={`flex ${isMini ? 'flex-col gap-1' : 'items-center gap-1'}`}>
          <button
            type="button"
            onClick={() => {
              if (isMobile) onCloseMobile();
              openIntro();
            }}
            title="Open interactive guide"
            aria-label="Open interactive guide"
            className={`flex items-center rounded-lg text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100 ascii:rounded-none ascii:font-mono ascii:text-[var(--ascii-ink)] ascii:hover:bg-[var(--ascii-hover)] ascii:hover:text-[var(--ascii-ink-strong)] cursor-pointer ${
              isMini ? 'h-9 w-full justify-center' : 'flex-1 justify-center gap-1.5 py-1.5 px-2'
            }`}
          >
            {isAscii ? (
              <span>{isMini ? '[?]' : '[?] Guide'}</span>
            ) : (
              <>
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                {!isMini && <span>Guide</span>}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isMobile) onCloseMobile();
              replaySplash();
            }}
            title="Replay opening splash screen"
            aria-label="Replay opening splash screen"
            className={`flex items-center rounded-lg text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100 ascii:rounded-none ascii:font-mono ascii:text-[var(--ascii-ink)] ascii:hover:bg-[var(--ascii-hover)] ascii:hover:text-[var(--ascii-ink-strong)] cursor-pointer ${
              isMini ? 'h-9 w-full justify-center' : 'flex-1 justify-center gap-1.5 py-1.5 px-2'
            }`}
          >
            {isAscii ? (
              <span>{isMini ? '[>]' : '[>] Splash'}</span>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 shrink-0" />
                {!isMini && <span>Splash</span>}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 68 : 240 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="hidden shrink-0 border-r border-slate-200 bg-white md:block dark:border-slate-800 dark:bg-slate-900 ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)]"
      >
        {renderNav(collapsed, false)}
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 flex md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div
              className="fixed inset-0 bg-slate-950/45"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)]"
            >
              {renderNav(false, true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
