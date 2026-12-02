import { useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Globe,
  Layers,
  ListChecks,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';
import { ASCII_PALETTES } from '../../lib/asciiPalettes';
import type { AsciiPalette, ThemeMode } from '../../types/settings';
import { Button } from '../ui';

interface IntroStep {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  asciiDiagram: string;
}

const STEPS: IntroStep[] = [
  {
    id: 'architecture',
    title: 'Clean HTTP-only architecture',
    subtitle: 'Decoupled React UI talking directly to the eay-scraper engine',
    body: 'Every screen communicates exclusively over local HTTP endpoints. Pure TypeScript resource clients keep server state in TanStack Query while local preferences stay lightweight in browser storage.',
    asciiDiagram: [
      '+-------------------+   HTTP /api/v1/*   +---------------------+',
      '|  React Dashboard  | -----------------> | eay-scraper daemon  |',
      '|  Hooks + UI Kit   | <----------------- | SQLite + YAML rules |',
      '+-------------------+    JSON payloads   +---------------------+',
    ].join('\n'),
  },
  {
    id: 'articles-sources',
    title: 'Articles & YAML sources',
    subtitle: 'Search extracted content and manage recipes without leaving the app',
    body: 'Browse articles with live search, provider filtering, and a sticky split reader. Open Sources to edit CSS selectors, hot-reload YAML recipes from disk, or queue an immediate provider scrape.',
    asciiDiagram: [
      '+-- Articles -------------------+  +-- Reader -----------------+',
      '| > SQLite WAL tuning     118w  |  | Inside SQLite WAL tuning  |',
      '|   Semiconductor lines    86w  |  | Ars Technica · Elena V.   |',
      '|   Retry queue design     98w  |  | [Open original ->]        |',
      '+-------------------------------+  +---------------------------+',
    ].join('\n'),
  },
  {
    id: 'scrape-queue',
    title: 'On-demand scrape & live queue',
    subtitle: 'Extract single URLs inline or dispatch bounded domain crawls',
    body: 'Test any URL immediately with inline preview on the Scrape screen. Monitor pending, leased, done, and dead-letter jobs on Queue with adaptive 3s/15s polling and one-click retry.',
    asciiDiagram: [
      'POST /api/v1/scrape/url  -->  [ Instant Article Preview ]',
      'POST /api/v1/crawl       -->  Pending [2] -> Leased [1] -> Done',
      'POST /queue/dead/:id/retry -> Requeue failed job with 1 click',
    ].join('\n'),
  },
  {
    id: 'personalize',
    title: 'Choose your workspace mode',
    subtitle: 'Switch seamlessly between Light, Dark, and Full ASCII (customizable palette)',
    body: 'Full ASCII defaults to Deep Dark Monochrome, and you can switch its color palette anytime to Amber, Cold Ice, Phosphor Green, or Light Paper. Try any mode below.',
    asciiDiagram: '',
  },
];

const THEME_CHOICES: {
  id: ThemeMode;
  label: string;
  asciiLabel: string;
  desc: string;
  icon: typeof Sun;
}[] = [
  {
    id: 'light',
    label: 'Light',
    asciiLabel: '[L] Light',
    desc: 'Crisp neutral canvas',
    icon: Sun,
  },
  {
    id: 'dark',
    label: 'Dark',
    asciiLabel: '[D] Dark',
    desc: 'Deep slate contrast',
    icon: Moon,
  },
  {
    id: 'ascii',
    label: 'Full ASCII',
    asciiLabel: '[A] Full ASCII',
    desc: 'Deep dark monochrome',
    icon: Terminal,
  },
];

export function IntroWalkthrough() {
  const {
    showIntro,
    completeIntro,
    preferences,
    isAscii,
    setTheme,
    setAsciiPalette,
    toggleSidebar,
  } = usePreferences();
  const [step, setStep] = useState(0);

  const current = STEPS[step];
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  const handleThemePick = (mode: ThemeMode, event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTheme(mode, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  const handlePalettePick = (palette: AsciiPalette, event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setAsciiPalette(palette, {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  return (
    <AnimatePresence>
      {showIntro && (
        <motion.div
          key="intro-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="intro-step-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[3px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            data-ascii-surface="panel"
            className={`w-full max-w-2xl overflow-hidden border ${
              isAscii
                ? 'border-dashed border-[var(--ascii-border)] bg-[var(--ascii-surface)] text-[var(--ascii-ink)]'
                : 'rounded-2xl border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            {/* Header */}
            <div
              className={`flex items-center justify-between border-b px-6 py-4 ${
                isAscii
                  ? 'border-dashed border-[var(--ascii-border)]'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs font-mono">
                <span
                  className={
                    isAscii
                      ? 'text-[var(--ascii-ink-strong)]'
                      : 'text-blue-600 dark:text-blue-400 font-semibold'
                  }
                >
                  {isAscii
                    ? `[ GUIDE ${step + 1}/${STEPS.length} ]`
                    : `Introduction · ${step + 1} of ${STEPS.length}`}
                </span>
              </div>
              <button
                type="button"
                onClick={completeIntro}
                aria-label="Close introduction"
                className={`p-1 transition-colors cursor-pointer ${
                  isAscii
                    ? 'font-mono text-xs text-[var(--ascii-ink-muted)] hover:text-[var(--ascii-ink-strong)]'
                    : 'rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {isAscii ? '[x]' : <X className="h-4 w-4" />}
              </button>
            </div>

            {/* Animated step body */}
            <div className="px-6 py-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-5"
                >
                  <div className="flex items-start gap-3">
                    {!isAscii && (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-blue-400">
                        {step === 0 && <Layers className="h-5 w-5" />}
                        {step === 1 && <FileText className="h-5 w-5" />}
                        {step === 2 && <ListChecks className="h-5 w-5" />}
                        {step === 3 && <Monitor className="h-5 w-5" />}
                      </div>
                    )}
                    <div>
                      <h2
                        id="intro-step-title"
                        className={`text-lg font-semibold tracking-tight ${
                          isAscii
                            ? 'font-mono text-[var(--ascii-ink-strong)]'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {isAscii ? `> ${current.title}` : current.title}
                      </h2>
                      <p
                        className={`mt-0.5 text-xs ${
                          isAscii
                            ? 'text-[var(--ascii-ink-muted)]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {current.subtitle}
                      </p>
                    </div>
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      isAscii
                        ? 'text-[var(--ascii-ink)] text-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {current.body}
                  </p>

                  {step < 3 ? (
                    <div
                      className={`overflow-x-auto p-4 font-mono text-xs leading-relaxed ${
                        isAscii
                          ? 'border border-dashed border-[var(--ascii-border)] bg-[var(--ascii-bg)] text-[var(--ascii-ink)]'
                          : 'rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                      }`}
                    >
                      <pre>{current.asciiDiagram}</pre>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {THEME_CHOICES.map((choice) => {
                          const Icon = choice.icon;
                          const active = preferences.theme === choice.id;
                          return (
                            <button
                              key={choice.id}
                              type="button"
                              onClick={(e) => handleThemePick(choice.id, e)}
                              className={`flex flex-col items-start gap-1.5 border p-3.5 text-left transition-all cursor-pointer ${
                                isAscii
                                  ? active
                                    ? 'border-[var(--ascii-accent)] bg-[var(--ascii-accent-soft)] text-[var(--ascii-ink-strong)]'
                                    : 'border-dashed border-[var(--ascii-border)] bg-[var(--ascii-bg)] text-[var(--ascii-ink-muted)] hover:border-[var(--ascii-accent)]'
                                  : active
                                    ? 'rounded-xl border-blue-600 bg-blue-50/70 text-slate-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-slate-100'
                                    : 'rounded-xl border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
                              }`}
                            >
                              <div className="flex w-full items-center justify-between">
                                {isAscii ? (
                                  <span className="font-mono text-xs font-semibold">
                                    {choice.asciiLabel}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                                    <Icon className="h-4 w-4" />
                                    {choice.label}
                                  </span>
                                )}
                                {active &&
                                  (isAscii ? (
                                    <span className="font-mono text-xs text-[var(--ascii-ink-strong)]">
                                      [*]
                                    </span>
                                  ) : (
                                    <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                  ))}
                              </div>
                              <span
                                className={`text-xs ${
                                  isAscii
                                    ? 'text-[var(--ascii-ink-muted)]'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {choice.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* ASCII palette selector right inside step 4 */}
                      <div
                        className={`space-y-2 border px-4 py-3 ${
                          isAscii
                            ? 'border-dashed border-[var(--ascii-border)] bg-[var(--ascii-bg)]'
                            : 'rounded-xl border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <p
                            className={`text-xs font-semibold ${
                              isAscii
                                ? 'text-[var(--ascii-ink-strong)]'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            ASCII palette preference
                          </p>
                          <span
                            className={`font-mono text-[11px] ${
                              isAscii
                                ? 'text-[var(--ascii-ink-muted)]'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            Default: Deep Monochrome
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {ASCII_PALETTES.map((palette) => {
                            const selected = preferences.asciiPalette === palette.id;
                            return (
                              <button
                                key={palette.id}
                                type="button"
                                onClick={(e) => handlePalettePick(palette.id, e)}
                                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                  isAscii
                                    ? selected
                                      ? 'border-[var(--ascii-accent)] bg-[var(--ascii-accent)] text-[var(--ascii-accent-ink)]'
                                      : 'border-dashed border-[var(--ascii-border)] text-[var(--ascii-ink)] hover:border-[var(--ascii-accent)]'
                                    : selected
                                      ? 'rounded-lg border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                                      : 'rounded-lg border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                                }`}
                              >
                                <span
                                  className="h-2.5 w-2.5 shrink-0 border border-black/20"
                                  style={{
                                    backgroundColor: palette.bg,
                                    boxShadow: `inset 0 0 0 2px ${palette.swatch}`,
                                  }}
                                  aria-hidden="true"
                                />
                                <span>{palette.short}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div
                        className={`flex items-center justify-between border px-4 py-3 ${
                          isAscii
                            ? 'border-dashed border-[var(--ascii-border)] bg-[var(--ascii-bg)]'
                            : 'rounded-xl border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
                        }`}
                      >
                        <div>
                          <p
                            className={`text-xs font-semibold ${
                              isAscii
                                ? 'text-[var(--ascii-ink-strong)]'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            Sidebar layout
                          </p>
                          <p
                            className={`text-xs ${
                              isAscii
                                ? 'text-[var(--ascii-ink-muted)]'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            Currently{' '}
                            {preferences.sidebarCollapsed ? 'Mini rail (68px)' : 'Expanded (240px)'}
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={toggleSidebar}
                          icon={
                            isAscii ? undefined : preferences.sidebarCollapsed ? (
                              <PanelLeftOpen className="h-3.5 w-3.5" />
                            ) : (
                              <PanelLeftClose className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {preferences.sidebarCollapsed ? 'Expand sidebar' : 'Try mini sidebar'}
                        </Button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer navigation */}
            <div
              className={`flex items-center justify-between border-t px-6 py-4 ${
                isAscii
                  ? 'border-dashed border-[var(--ascii-border)]'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(idx)}
                    aria-label={`Go to step ${idx + 1}`}
                    className={`transition-all cursor-pointer ${
                      isAscii
                        ? `font-mono text-xs px-1 ${
                            idx === step
                              ? 'text-[var(--ascii-ink-strong)] font-bold'
                              : 'text-[var(--ascii-ink-faint)] hover:text-[var(--ascii-ink)]'
                          }`
                        : `h-1.5 rounded-full ${
                            idx === step
                              ? 'w-5 bg-blue-600 dark:bg-blue-400'
                              : 'w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700'
                          }`
                    }`}
                  >
                    {isAscii ? (idx === step ? '[#]' : '[.]') : null}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {!isFirst && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    icon={isAscii ? undefined : <ArrowLeft className="h-3.5 w-3.5" />}
                  >
                    Back
                  </Button>
                )}

                {isLast ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={completeIntro}
                    icon={isAscii ? undefined : <Globe className="h-3.5 w-3.5" />}
                  >
                    Enter dashboard
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                  >
                    <span>Next</span>
                    {!isAscii && <ArrowRight className="h-3.5 w-3.5" />}
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
