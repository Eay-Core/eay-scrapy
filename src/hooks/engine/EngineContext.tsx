import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getReadyz } from '../../lib/engine/health';
import { getEngineInfo, isTauriRuntime } from '../../lib/tauri';

export type EngineConnectionStatus = 'starting' | 'ready' | 'down';

export interface EngineContextValue {
  base: string;
  status: EngineConnectionStatus;
  error: string | null;
  managed: boolean;
  dataDir: string | null;
  reconnect: () => void;
  setCustomBase: (nextBase: string) => void;
}

const CUSTOM_BASE_KEY = 'eay_scrapy_engine_url';

export const engineKey = (base: string, ...parts: unknown[]) =>
  ['engine', base, ...parts] as const;

export const EngineContext = createContext<EngineContextValue | null>(null);

function resolveInitialBrowserBase(): string {
  const envUrl = import.meta.env.VITE_ENGINE_URL?.trim();
  if (envUrl) return envUrl;
  try {
    const saved = window.localStorage.getItem(CUSTOM_BASE_KEY)?.trim();
    if (saved) return saved;
  } catch {
    // Ignore storage unavailability
  }
  return '';
}

export function EngineProvider({ children }: { children: ReactNode }) {
  const [base, setBase] = useState<string>(() => resolveInitialBrowserBase());
  const [status, setStatus] = useState<EngineConnectionStatus>('starting');
  const [error, setError] = useState<string | null>(null);
  const [managed, setManaged] = useState<boolean>(false);
  const [dataDir, setDataDir] = useState<string | null>(null);
  const [attemptToken, setAttemptToken] = useState<number>(0);
  const resolvedTauriRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function bootstrapAndPoll() {
      let targetBase = base;

      if (isTauriRuntime() && !resolvedTauriRef.current) {
        try {
          const info = await getEngineInfo(base);
          if (cancelled) return;
          resolvedTauriRef.current = true;
          setManaged(info.managed);
          setDataDir(info.data_dir);
          if (info.error) {
            setStatus('down');
            setError(info.error);
            return;
          }
          targetBase = `http://127.0.0.1:${info.port}`;
          setBase(targetBase);
        } catch (err) {
          if (cancelled) return;
          setStatus('down');
          setError(err instanceof Error ? err.message : 'Failed to resolve Tauri engine port');
          return;
        }
      }

      setStatus('starting');
      setError(null);

      let retries = 0;
      const maxInitialRetries = 12;

      const checkReady = async () => {
        if (cancelled) return;
        try {
          const res = await getReadyz(targetBase);
          if (cancelled) return;
          if (res.ready) {
            setStatus('ready');
            setError(null);
            if (!isTauriRuntime()) {
              getEngineInfo(targetBase)
                .then((info) => {
                  if (!cancelled) {
                    setManaged(info.managed);
                    setDataDir(info.data_dir);
                  }
                })
                .catch(() => {
                  // External engine daemon may not expose _host info; ignore safely
                });
            }
            return;
          }
        } catch (err) {
          if (cancelled) return;
          retries += 1;
          if (retries >= maxInitialRetries) {
            setStatus('down');
            setError(
              err instanceof Error
                ? err.message
                : `Unable to reach engine at ${targetBase || window.location.origin}`,
            );
            return;
          }
        }
        window.setTimeout(checkReady, 800);
      };

      void checkReady();
    }

    void bootstrapAndPoll();

    return () => {
      cancelled = true;
    };
  }, [base, attemptToken]);

  const reconnect = useCallback(() => {
    setAttemptToken((prev) => prev + 1);
  }, []);

  const setCustomBase = useCallback((nextBase: string) => {
    const cleaned = nextBase.trim().replace(/\/$/, '');
    try {
      if (cleaned) {
        window.localStorage.setItem(CUSTOM_BASE_KEY, cleaned);
      } else {
        window.localStorage.removeItem(CUSTOM_BASE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
    setBase(cleaned);
    setAttemptToken((prev) => prev + 1);
  }, []);

  const value = useMemo<EngineContextValue>(
    () => ({
      base,
      status,
      error,
      managed,
      dataDir,
      reconnect,
      setCustomBase,
    }),
    [base, status, error, managed, dataDir, reconnect, setCustomBase],
  );

  return <EngineContext.Provider value={value}>{children}</EngineContext.Provider>;
}

export function useEngine(): EngineContextValue {
  const ctx = useContext(EngineContext);
  if (!ctx) {
    throw new Error('useEngine must be used within an EngineProvider');
  }
  return ctx;
}
