import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useEngine, useHealth } from '../../hooks/engine';
import { usePreferences } from '../../hooks/usePreferences';

const ASCII_LOGO = [
  ' _____   ___  __   __   ____   ____  ____    ___   ____  __   __',
  '| ____| / _ \\ \\ \\ / /  / ___| / ___||  _ \\  / _ \\ |  _ \\ \\ \\ / /',
  '|  _|  | |_| | \\ V /   \\___ \\| |    | |_) || |_| || |_) | \\ V / ',
  '| |___ |  _  |  | |     ___) | |___ |  _ < |  _  ||  __/   | |  ',
  '|_____||_| |_|  |_|    |____/ \\____||_| \\_\\|_| |_||_|      |_|  ',
];

const BOOT_STEPS = [
  'Initializing clean HTTP client layer',
  'Resolving eay-scraper engine endpoint',
  'Verifying /readyz & loading recipe index',
  'Workspace ready',
];

export function SplashScreen() {
  const { showSplash, dismissSplash, isAscii } = usePreferences();
  const { status } = useEngine();
  const healthQuery = useHealth();
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!showSplash) {
      setStepIndex(0);
      return;
    }

    const t1 = window.setTimeout(() => setStepIndex(1), 320);
    const t2 = window.setTimeout(() => setStepIndex(2), 760);
    const t3 = window.setTimeout(() => setStepIndex(3), 1280);
    const autoDone = window.setTimeout(() => dismissSplash(), 1950);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(autoDone);
    };
  }, [showSplash, dismissSplash]);

  const progressPct = Math.min(100, Math.round(((stepIndex + 1) / BOOT_STEPS.length) * 100));
  const asciiBarFilled = Math.round((progressPct / 100) * 28);
  const asciiProgressBar = `[${'#'.repeat(asciiBarFilled)}${'.'.repeat(28 - asciiBarFilled)}] ${progressPct}%`;

  return (
    <AnimatePresence>
      {showSplash && (
        <motion.div
          key="splash-screen"
          role="dialog"
          aria-modal="true"
          aria-label="EAY Scrapy startup screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed inset-0 z-[80] flex flex-col items-center justify-center px-6 ${
            isAscii
              ? 'bg-[var(--ascii-bg)] text-[var(--ascii-ink)] ascii-scanlines'
              : 'bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100'
          }`}
        >
          <div
            data-ascii-surface="panel"
            className={`w-full max-w-xl ${
              isAscii
                ? 'border border-dashed border-[var(--ascii-border)] bg-[var(--ascii-surface)] p-7'
                : 'rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            {/* Animated ASCII Logo Monogram */}
            <div className="overflow-x-auto">
              <pre
                className={`font-mono text-[8px] leading-[1.15] sm:text-[10px] select-none ${
                  isAscii ? 'text-[var(--ascii-ink-strong)]' : 'text-blue-600 dark:text-blue-400'
                }`}
              >
                {ASCII_LOGO.map((line, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.06, duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="block"
                  >
                    {line}
                  </motion.span>
                ))}
              </pre>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.3 }}
              className="mt-5 flex items-baseline justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800 ascii:border-dashed ascii:border-[var(--ascii-border)]"
            >
              <div>
                <h1
                  className={`text-lg font-semibold tracking-tight ${
                    isAscii ? 'font-mono text-[var(--ascii-ink-strong)]' : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  EAY Scrapy
                </h1>
                <p
                  className={`mt-0.5 text-xs ${
                    isAscii ? 'text-[var(--ascii-ink-muted)]' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Local-first desktop workbench for eay-engine-scraper
                </p>
              </div>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isAscii ? 'text-[var(--ascii-ink-muted)]' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {healthQuery.data?.version ? `v${healthQuery.data.version}` : 'v0.4.2'}
              </span>
            </motion.div>

            {/* Live boot step progression */}
            <div className="mt-5 space-y-2">
              {BOOT_STEPS.map((label, idx) => {
                const done = idx < stepIndex || (idx === 3 && stepIndex === 3);
                const active = idx === stepIndex && idx < 3;
                return (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: idx <= stepIndex ? 1 : 0.3, x: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center justify-between gap-3 font-mono text-xs"
                  >
                    <span
                      className={
                        isAscii
                          ? done
                            ? 'text-[var(--ascii-ink)]'
                            : active
                              ? 'text-[var(--ascii-ink-strong)]'
                              : 'text-[var(--ascii-ink-faint)]'
                          : done
                            ? 'text-slate-800 dark:text-slate-200'
                            : active
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-400 dark:text-slate-600'
                      }
                    >
                      {done ? '[ok]' : active ? '[..]' : '[  ]'} {label}
                      {active && <span className="ml-1 animate-ascii-cursor">_</span>}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Progress indicator */}
            <div className="mt-5">
              {isAscii ? (
                <p className="font-mono text-xs tabular-nums text-[var(--ascii-ink-strong)]">
                  {asciiProgressBar}
                </p>
              ) : (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <motion.div
                    className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                    initial={{ width: '12%' }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between text-xs">
              <span
                className={`font-mono ${
                  isAscii ? 'text-[var(--ascii-ink-muted)]' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Engine: {status === 'ready' ? 'ready' : status}
              </span>
              <button
                type="button"
                onClick={dismissSplash}
                className={`font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isAscii
                    ? 'font-mono text-[var(--ascii-ink-strong)] hover:opacity-80'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {isAscii ? '[ Skip Intro -> ]' : 'Skip'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
