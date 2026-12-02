import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';
import { useToast, type ToastTone } from '../../hooks/useToast';

const TONE_ICON: Record<ToastTone, typeof Info> = {
  success: CheckCircle2,
  info: Info,
  error: AlertCircle,
};

const TONE_ASCII: Record<ToastTone, string> = {
  success: '[OK]',
  info: '[ii]',
  error: '[!!]',
};

const TONE_COLOR: Record<ToastTone, string> = {
  success: 'text-emerald-600 dark:text-emerald-400 ascii:text-[var(--ascii-success)]',
  info: 'text-blue-600 dark:text-blue-400 ascii:text-[var(--ascii-ink-strong)]',
  error: 'text-red-600 dark:text-red-400 ascii:text-[var(--ascii-danger)]',
};

export function ToastViewport() {
  const { toasts, dismiss } = useToast();
  const { isAscii } = usePreferences();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-12 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = TONE_ICON[toast.tone];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              data-ascii-surface="panel"
              className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-lg dark:border-slate-800 dark:bg-slate-900 ascii:rounded-none ascii:border-dashed ascii:border-[var(--ascii-border)] ascii:bg-[var(--ascii-surface)]"
            >
              {isAscii ? (
                <span className={`font-mono text-xs font-semibold shrink-0 ${TONE_COLOR[toast.tone]}`}>
                  {TONE_ASCII[toast.tone]}
                </span>
              ) : (
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${TONE_COLOR[toast.tone]}`} />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 ascii:text-[var(--ascii-ink-strong)]">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 ascii:text-[var(--ascii-ink-muted)] break-words">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ascii:font-mono ascii:text-xs ascii:text-[var(--ascii-ink-muted)] ascii:hover:text-[var(--ascii-ink-strong)] cursor-pointer"
              >
                {isAscii ? '[x]' : <X className="h-3.5 w-3.5" />}
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
