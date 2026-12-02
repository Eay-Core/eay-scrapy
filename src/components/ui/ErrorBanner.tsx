import { AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';
import { Button } from './Button';

export interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ title = 'Request failed', message, onRetry }: ErrorBannerProps) {
  const { isAscii } = usePreferences();

  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200 ascii:rounded-none ascii:border-dashed ascii:border-red-500/60 ascii:bg-[var(--ascii-surface)] ascii:text-[var(--ascii-danger)]"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {isAscii ? (
          <span className="font-mono text-xs font-semibold text-[var(--ascii-danger)] shrink-0">
            [!]
          </span>
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
        )}
        <div className="min-w-0">
          <p className="font-medium">{title}</p>
          <p className="mt-0.5 text-xs text-red-700/90 dark:text-red-300/90 ascii:text-[var(--ascii-ink)] break-words">
            {message}
          </p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </motion.div>
  );
}
