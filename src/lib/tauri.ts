import type { AppSettings, EngineInfo, SaveSettingsInput } from '../types/settings';
import { engineFetch } from './engine/http';

interface TauriInternals {
  invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && typeof window.__TAURI_INTERNALS__?.invoke === 'function';
}

async function invokeTauri<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!window.__TAURI_INTERNALS__?.invoke) {
    throw new Error(`Tauri runtime unavailable for command: ${cmd}`);
  }
  return window.__TAURI_INTERNALS__.invoke<T>(cmd, args);
}

/**
 * Resolves engine connection metadata:
 * 1. Tauri shell: invoke('get_engine_info') -> http://127.0.0.1:<port>
 * 2. Browser dev/preview: VITE_ENGINE_URL or same-origin built-in daemon
 */
export async function getEngineInfo(fallbackBase: string): Promise<EngineInfo> {
  if (isTauriRuntime()) {
    return invokeTauri<EngineInfo>('get_engine_info');
  }
  return engineFetch<EngineInfo>(fallbackBase, '/api/v1/_host/engine-info');
}

export async function restartEngine(base: string): Promise<EngineInfo> {
  if (isTauriRuntime()) {
    return invokeTauri<EngineInfo>('restart_engine');
  }
  return engineFetch<EngineInfo>(base, '/api/v1/_host/restart', { method: 'POST' });
}

export async function getHostSettings(base: string): Promise<AppSettings> {
  if (isTauriRuntime()) {
    return invokeTauri<AppSettings>('get_settings');
  }
  return engineFetch<AppSettings>(base, '/api/v1/_host/settings');
}

export async function saveHostSettings(base: string, input: SaveSettingsInput): Promise<AppSettings> {
  if (isTauriRuntime()) {
    return invokeTauri<AppSettings>('save_settings', { settings: input });
  }
  return engineFetch<AppSettings>(base, '/api/v1/_host/settings', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function openDataDir(): Promise<{ opened: boolean; message: string }> {
  if (isTauriRuntime()) {
    await invokeTauri<void>('open_data_dir');
    return { opened: true, message: 'Opened data directory in system file manager.' };
  }
  return {
    opened: false,
    message: 'Opening the local filesystem folder is available in the Tauri desktop app.',
  };
}
