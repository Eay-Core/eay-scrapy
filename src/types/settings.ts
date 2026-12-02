export type ThemeMode = 'light' | 'dark' | 'ascii';
export type AsciiPalette = 'monochrome' | 'amber' | 'ice' | 'phosphor' | 'paper';
export type TableDensity = 'comfortable' | 'compact';

export interface UIPreferences {
  theme: ThemeMode;
  asciiPalette: AsciiPalette;
  density: TableDensity;
  lastProviderFilter: string;
  sidebarCollapsed: boolean;
  hasSeenIntro: boolean;
}

export interface EngineInfo {
  port: number;
  managed: boolean;
  version: string;
  error: string | null;
  data_dir: string;
}

/**
 * Stored in <app_data>/settings.json by the Tauri shell (or host daemon in browser mode).
 * Secret tokens live in the OS keychain; settings only expose set/not-set flags.
 */
export interface AppSettings {
  proxies: string[];
  workers: number;
  scrape_interval_seconds: number;
  threads_token_set: boolean;
  instagram_token_set: boolean;
  data_dir: string;
}

export interface SaveSettingsInput {
  proxies: string[];
  workers: number;
  scrape_interval_seconds: number;
  threads_token?: string;
  instagram_token?: string;
  clear_threads_token?: boolean;
  clear_instagram_token?: boolean;
}
