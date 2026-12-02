import type { ReactElement } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { EngineContext, type EngineContextValue } from '../hooks/engine/EngineContext';
import { PreferencesProvider } from '../hooks/usePreferences';
import { ToastProvider } from '../hooks/useToast';

export interface MockRouteResponse {
  status?: number;
  body?: unknown;
}

export type MockEngineTable = Record<string, MockRouteResponse>;

/**
 * Replaces global fetch with a strict route table keyed by "<METHOD> <pathAndQuery>".
 * Fails immediately on unmocked requests as specified in architecture §8.
 */
export function mockEngine(routes: MockEngineTable, base = 'http://127.0.0.1:8089') {
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const method = (init?.method ?? 'GET').toUpperCase();
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const path = rawUrl.startsWith(base) ? rawUrl.slice(base.length) : rawUrl;
    const key = `${method} ${path}`;
    const entry = routes[key];

    if (!entry) {
      throw new Error(`Unmocked engine request: ${key}`);
    }

    const status = entry.status ?? 200;
    return new Response(entry.body === undefined ? null : JSON.stringify(entry.body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  });

  return spy;
}

export interface RenderWithEngineOptions extends Omit<RenderOptions, 'wrapper'> {
  routes?: string[];
  base?: string;
  engine?: Partial<EngineContextValue>;
}

export function renderWithEngine(
  ui: ReactElement,
  { routes = ['/articles'], base = 'http://127.0.0.1:8089', engine, ...options }: RenderWithEngineOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const engineValue: EngineContextValue = {
    base,
    status: 'ready',
    error: null,
    managed: true,
    dataDir: '/tmp/eay-scrapy',
    reconnect: vi.fn(),
    setCustomBase: vi.fn(),
    ...engine,
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={routes}>
        <PreferencesProvider>
          <ToastProvider>
            <EngineContext.Provider value={engineValue}>{ui}</EngineContext.Provider>
          </ToastProvider>
        </PreferencesProvider>
      </MemoryRouter>
    </QueryClientProvider>,
    options,
  );
}
