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
import type { AsciiPalette, TableDensity, ThemeMode, UIPreferences } from '../types/settings';

const PREFS_STORAGE_KEY = 'eay_scrapy_preferences_v3';

const DEFAULT_PREFERENCES: UIPreferences = {
  theme: 'light',
  asciiPalette: 'monochrome',
  density: 'comfortable',
  lastProviderFilter: '',
  sidebarCollapsed: false,
  hasSeenIntro: false,
};

function parseTheme(val: unknown): ThemeMode {
  if (val === 'dark' || val === 'ascii' || val === 'light') return val;
  return 'light';
}

function parseAsciiPalette(val: unknown): AsciiPalette {
  if (
    val === 'monochrome' ||
    val === 'amber' ||
    val === 'ice' ||
    val === 'phosphor' ||
    val === 'paper'
  ) {
    return val;
  }
  return 'monochrome';
}

function readStoredPreferences(): UIPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UIPreferences>;
    return {
      theme: parseTheme(parsed.theme),
      asciiPalette: parseAsciiPalette(parsed.asciiPalette),
      density: parsed.density === 'compact' ? 'compact' : 'comfortable',
      lastProviderFilter:
        typeof parsed.lastProviderFilter === 'string' ? parsed.lastProviderFilter : '',
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      hasSeenIntro: Boolean(parsed.hasSeenIntro),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export interface ThemeTransitionState {
  active: boolean;
  key: number;
  fromTheme: ThemeMode;
  targetTheme: ThemeMode;
  targetAsciiPalette: AsciiPalette;
  origin: { x: number; y: number };
}

interface PreferencesContextValue {
  preferences: UIPreferences;
  isAscii: boolean;
  themeTransition: ThemeTransitionState | null;
  showSplash: boolean;
  showIntro: boolean;
  setTheme: (theme: ThemeMode, origin?: { x: number; y: number }) => void;
  setAsciiPalette: (palette: AsciiPalette, origin?: { x: number; y: number }) => void;
  cycleTheme: (origin?: { x: number; y: number }) => void;
  setDensity: (density: TableDensity) => void;
  setLastProviderFilter: (provider: string) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  dismissSplash: () => void;
  completeIntro: () => void;
  openIntro: () => void;
  replaySplash: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const THEME_ORDER: ThemeMode[] = ['light', 'dark', 'ascii'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UIPreferences>(readStoredPreferences);
  const [themeTransition, setThemeTransition] = useState<ThemeTransitionState | null>(null);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    return typeof import.meta !== 'undefined' && import.meta.env?.MODE !== 'test';
  });
  const [showIntro, setShowIntro] = useState<boolean>(false);

  const transitionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', preferences.theme === 'dark');
    root.classList.toggle('ascii', preferences.theme === 'ascii');
    root.dataset.asciiPalette = preferences.asciiPalette;
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota errors
    }
  }, [preferences]);

  useEffect(() => {
    return () => {
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const triggerTransition = useCallback(
    (
      nextTheme: ThemeMode,
      nextPalette: AsciiPalette,
      origin?: { x: number; y: number },
    ) => {
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      transitionTimersRef.current = [];

      if (prefersReducedMotion()) {
        setPreferences((prev) => ({
          ...prev,
          theme: nextTheme,
          asciiPalette: nextPalette,
        }));
        return;
      }

      const resolvedOrigin = origin ?? {
        x: Math.round(window.innerWidth * 0.12),
        y: Math.round(window.innerHeight * 0.88),
      };

      setThemeTransition({
        active: true,
        key: Date.now(),
        fromTheme: preferences.theme,
        targetTheme: nextTheme,
        targetAsciiPalette: nextPalette,
        origin: resolvedOrigin,
      });

      const swapTimer = window.setTimeout(() => {
        setPreferences((prev) => ({
          ...prev,
          theme: nextTheme,
          asciiPalette: nextPalette,
        }));
      }, 260);

      const endTimer = window.setTimeout(() => {
        setThemeTransition(null);
      }, 760);

      transitionTimersRef.current = [swapTimer, endTimer];
    },
    [preferences.theme],
  );

  const setTheme = useCallback(
    (nextTheme: ThemeMode, origin?: { x: number; y: number }) => {
      if (nextTheme === preferences.theme) return;
      triggerTransition(nextTheme, preferences.asciiPalette, origin);
    },
    [preferences.theme, preferences.asciiPalette, triggerTransition],
  );

  const setAsciiPalette = useCallback(
    (nextPalette: AsciiPalette, origin?: { x: number; y: number }) => {
      if (preferences.theme === 'ascii' && nextPalette === preferences.asciiPalette) return;
      if (preferences.theme === 'ascii' && origin) {
        triggerTransition('ascii', nextPalette, origin);
      } else {
        setPreferences((prev) => ({ ...prev, asciiPalette: nextPalette }));
      }
    },
    [preferences.theme, preferences.asciiPalette, triggerTransition],
  );

  const cycleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const idx = THEME_ORDER.indexOf(preferences.theme);
      const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
      setTheme(next, origin);
    },
    [preferences.theme, setTheme],
  );

  const setDensity = useCallback((density: TableDensity) => {
    setPreferences((prev) => ({ ...prev, density }));
  }, []);

  const setLastProviderFilter = useCallback((lastProviderFilter: string) => {
    setPreferences((prev) => ({ ...prev, lastProviderFilter }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setPreferences((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, []);

  const setSidebarCollapsed = useCallback((sidebarCollapsed: boolean) => {
    setPreferences((prev) => ({ ...prev, sidebarCollapsed }));
  }, []);

  const dismissSplash = useCallback(() => {
    setShowSplash(false);
    setPreferences((prev) => {
      if (!prev.hasSeenIntro) {
        setShowIntro(true);
      }
      return prev;
    });
  }, []);

  const completeIntro = useCallback(() => {
    setShowIntro(false);
    setPreferences((prev) => ({ ...prev, hasSeenIntro: true }));
  }, []);

  const openIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  const replaySplash = useCallback(() => {
    setShowIntro(false);
    setShowSplash(true);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      isAscii: preferences.theme === 'ascii',
      themeTransition,
      showSplash,
      showIntro,
      setTheme,
      setAsciiPalette,
      cycleTheme,
      setDensity,
      setLastProviderFilter,
      toggleSidebar,
      setSidebarCollapsed,
      dismissSplash,
      completeIntro,
      openIntro,
      replaySplash,
    }),
    [
      preferences,
      themeTransition,
      showSplash,
      showIntro,
      setTheme,
      setAsciiPalette,
      cycleTheme,
      setDensity,
      setLastProviderFilter,
      toggleSidebar,
      setSidebarCollapsed,
      dismissSplash,
      completeIntro,
      openIntro,
      replaySplash,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
