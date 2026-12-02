import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { EngineError, engineFetch, getQueueStats, listArticles } from '../lib/engine';
import { AppShell } from '../components/layout/AppShell';
import { QueuePage } from '../components/queue/QueuePage';
import { mockEngine, renderWithEngine } from './render';

const BASE = 'http://127.0.0.1:8089';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('lib/engine HTTP client', () => {
  it('parses JSON responses and forwards query parameters', async () => {
    mockEngine(
      {
        'GET /api/v1/articles?provider=ars-technica&q=rust&limit=10&offset=0': {
          body: { items: [], total: 0, limit: 10, offset: 0 },
        },
      },
      BASE,
    );

    const result = await listArticles(BASE, {
      provider: 'ars-technica',
      q: 'rust',
      limit: 10,
      offset: 0,
    });

    expect(result.total).toBe(0);
    expect(result.items).toEqual([]);
  });

  it('throws EngineError with message from { error } failure payload', async () => {
    mockEngine(
      {
        'GET /api/v1/queue': {
          status: 503,
          body: { error: 'sqlite busy' },
        },
      },
      BASE,
    );

    await expect(getQueueStats(BASE)).rejects.toMatchObject({
      name: 'EngineError',
      message: 'sqlite busy',
      status: 503,
    });
  });

  it('falls back to HTTP status message when error body is empty', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 500 }));
    await expect(engineFetch(BASE, '/health')).rejects.toBeInstanceOf(EngineError);
  });
});

describe('QueuePage integration', () => {
  it('renders live queue counts and dead-letter errors from engine API', async () => {
    mockEngine(
      {
        'GET /api/v1/queue': {
          body: { pending: 2, leased: 1, done: 48, dead: 1 },
        },
        'GET /api/v1/queue/dead': {
          body: [
            {
              id: 'job_dead_1',
              kind: { type: 'Provider', provider_id: 'reuters-tech' },
              attempts: 5,
              last_error: 'HTTP 429 Too Many Requests',
              failed_at: '2026-12-01T08:40:00Z',
              created_at: '2026-12-01T08:15:00Z',
            },
          ],
        },
      },
      BASE,
    );

    renderWithEngine(<QueuePage />, { routes: ['/queue'], base: BASE });

    await waitFor(() => {
      expect(screen.getByText('HTTP 429 Too Many Requests')).toBeInTheDocument();
    });
    expect(screen.getByText('48')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});

describe('CommandPalette (Ctrl+K)', () => {
  const baseRoutes = {
    'GET /health': {
      body: {
        status: 'ok',
        version: '0.4.2',
        article_count: 12,
        recipe_count: 1,
        chrome_available: true,
        uptime_secs: 600,
      },
    },
    'GET /api/v1/queue': {
      body: { pending: 0, leased: 0, done: 12, dead: 0 },
    },
    'GET /api/v1/queue/dead': {
      body: [],
    },
    'GET /api/v1/recipes': {
      body: [
        {
          id: 'ars-technica',
          name: 'Ars Technica',
          base_url: 'https://arstechnica.com',
          mode: 'rss',
          category: 'Technology',
          country: 'US',
          requires_js: false,
          enabled: true,
          updated_at: '2026-12-01T08:00:00Z',
        },
      ],
    },
    'POST /api/v1/recipes/reload': {
      body: { loaded: 4 },
    },
    'POST /api/v1/scrape/provider/ars-technica': {
      body: { status: 'queued', job_id: 'job_99' },
    },
  };

  it('opens on Ctrl+K, navigates to a section, and triggers scraper actions', async () => {
    const fetchSpy = mockEngine(baseRoutes, BASE);

    renderWithEngine(
      <AppShell>
        <Routes>
          <Route path="/articles" element={<div>Articles view marker</div>} />
          <Route path="/settings" element={<div>Settings view marker</div>} />
        </Routes>
      </AppShell>,
      { routes: ['/articles'], base: BASE },
    );

    expect(screen.getByText('Articles view marker')).toBeInTheDocument();

    // Open with Ctrl+K
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    const input = await screen.findByRole('combobox', {
      name: /search commands or paste a url to scrape/i,
    });
    expect(input).toHaveFocus();

    // Filter and navigate to Settings via keyboard Enter
    fireEvent.change(input, { target: { value: 'Go to Settings' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByText('Settings view marker')).toBeInTheDocument();
    });

    // Re-open and trigger a live source recipe scrape
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const searchInput = await screen.findByRole('combobox', {
      name: /search commands or paste a url to scrape/i,
    });

    await waitFor(() => {
      expect(screen.getByText('Scrape Ars Technica')).toBeInTheDocument();
    });

    fireEvent.change(searchInput, { target: { value: 'Scrape Ars Technica' } });
    fireEvent.keyDown(searchInput, { key: 'Enter' });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `${BASE}/api/v1/scrape/provider/ars-technica`,
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });
});
