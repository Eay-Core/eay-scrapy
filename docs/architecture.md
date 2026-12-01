# EAY Scrapy architecture

EAY Scrapy is a desktop app for running and browsing the [eay-engine-scraper](https://github.com/Eay-Core/eay-engine-scraper) engine. The engine ships inside the installer, so users install nothing else.

This document covers the React frontend and how it talks to the engine. It follows the same pattern as eay-workspace + eay-core, so code and conventions can be copied from there.

## 1. Overview

```
┌──────────────────────── EAY Scrapy (Tauri v2) ───────────────────────┐
│                                                                      │
│  React UI (Vite)  ──fetch──▶  http://127.0.0.1:<port>/api/v1/...      │
│        ▲                                   │                         │
│        │ invoke('get_engine_info')         │                         │
│        │                                   ▼                         │
│  Rust shell (src-tauri)  ──spawn──▶  sidecar: eay-scraper daemon      │
│   - picks a free port                - SQLite: articles + job queue   │
│   - passes data dir, proxies,        - recipes/*.yaml (hot reload)    │
│     tokens as args / env             - workers, crawler, headless     │
│   - kills the sidecar on exit                                         │
└──────────────────────────────────────────────────────────────────────┘
```

- **Engine repo** (`eay-engine-scraper`, public) owns scraping and the HTTP API. It publishes one `eay-scraper` binary per OS on each tag.
- **App repo** (`eay-scrapy`, private) owns the UI, the Tauri shell, packaging, signing and in-app updates.
- The frontend only talks HTTP. It never reads SQLite or recipe files directly. Anything the UI needs goes through the engine API, so the CLI and the app stay in sync.

## 2. Stack

Same versions as eay-workspace unless noted.

| Concern | Choice |
|---|---|
| Shell | Tauri v2 (`plugin-shell` for the sidecar, `plugin-updater`, `plugin-process`, `plugin-opener`) |
| UI | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4, `lucide-react` icons |
| Server state | TanStack Query v5 |
| Routing | `react-router` with `HashRouter` (the bundle is served statically) |
| Tests | Vitest + Testing Library + jsdom, with a `mockEngine` fetch table |

No global state library. Server data lives in React Query; UI state lives in components; the few persisted preferences (theme, table density, last filter) live in `localStorage`.

## 3. Folder layout

```
eay-scrapy/
├── src/
│   ├── main.tsx               # QueryClientProvider, HashRouter, EngineProvider
│   ├── App.tsx                # layout shell + routes
│   ├── lib/engine/            # HTTP client, one file per resource
│   │   ├── http.ts            # engineFetch(), EngineError
│   │   ├── articles.ts
│   │   ├── recipes.ts
│   │   ├── scrape.ts          # scrape url, scrape provider, crawl
│   │   ├── queue.ts
│   │   ├── proxies.ts
│   │   └── health.ts
│   ├── types/engine.ts        # TS mirrors of engine JSON
│   ├── hooks/
│   │   ├── engine/            # useEngine (connection), engineKey(), query/mutation hooks
│   │   └── useDesktopUpdater.ts
│   ├── components/
│   │   ├── layout/            # Sidebar, StatusBar (engine status, queue counts)
│   │   ├── articles/
│   │   ├── sources/
│   │   ├── queue/
│   │   ├── scrape/
│   │   └── settings/
│   └── test/render.tsx        # renderWithEngine, mockEngine
├── src-tauri/
│   ├── src/lib.rs             # sidecar lifecycle, get_engine_info command
│   ├── resources/recipes/     # default recipes, copied on first run
│   ├── binaries/              # eay-scraper-<target-triple>[.exe]
│   └── tauri.conf.json
├── scripts/
│   ├── prepare-sidecar.cjs    # copy engine binary for the host triple
│   └── latest-json.cjs        # updater manifest (from eay-workspace)
└── .github/workflows/release-desktop.yml
```

Rule: components import hooks, hooks import `lib/engine`, `lib/engine` imports nothing from React. This keeps the client testable without rendering.

## 4. Screens

| Route | Screen | Engine calls |
|---|---|---|
| `/articles` | Article list with provider filter, paging; detail panel with text, metadata, open original | `GET /api/v1/articles`, `GET /api/v1/articles/:id` |
| `/sources` | Recipe list (name, category, country, mode, JS), "Scrape now", editor, reload | `GET/POST /api/v1/recipes`, `POST /api/v1/recipes/reload`, `POST /api/v1/scrape/provider/:id` |
| `/scrape` | One URL scrape with result preview; domain crawl form | `POST /api/v1/scrape/url`, `POST /api/v1/crawl` |
| `/queue` | Pending / leased / done / dead counts; dead-letter list with last error | `GET /api/v1/queue`, `GET /api/v1/queue/dead` |
| `/settings` | Proxies (with health from the pool), social tokens, scrape interval, workers, data folder | `GET /api/v1/proxies`; the rest is app config, see §6.4 |

The status bar on every screen shows engine status (`/readyz`), version, article count and queue counts.

## 5. Frontend data layer

### 5.1 Client

```ts
// lib/engine/http.ts
export class EngineError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function engineFetch<T>(base: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...init.headers },
  });
  const body = await res.json().catch(() => ({}));
  // The engine returns { "error": "<message>" } on failure.
  if (!res.ok) throw new EngineError(body?.error ?? `HTTP ${res.status}`, res.status);
  return body as T;
}
```

Each resource file is a set of plain functions taking `base`, e.g. `listArticles(base, { provider, limit, offset })`.

### 5.2 Connection

`EngineProvider` resolves the base URL once at startup:

1. In Tauri: `invoke('get_engine_info')` → `{ port, managed, error }`, base = `http://127.0.0.1:<port>`.
2. In the browser (`npm run dev` without Tauri): `VITE_ENGINE_URL`, default `http://127.0.0.1:8089`, for running against a daemon started by hand.

It then polls `/readyz` until ready and exposes `{ base, status: 'starting' | 'ready' | 'down', error }`. Queries are `enabled` only when `status === 'ready'`, as in eay-workspace.

### 5.3 Query keys and freshness

```ts
export const engineKey = (base: string, ...parts: unknown[]) => ['engine', base, ...parts] as const;
```

| Data | Key | Refresh |
|---|---|---|
| Health | `engineKey(base, 'health')` | every 10 s |
| Queue stats | `engineKey(base, 'queue')` | every 3 s while any job is pending or leased, else 15 s |
| Dead letters | `engineKey(base, 'queue', 'dead')` | on screen focus |
| Articles page | `engineKey(base, 'articles', { provider, offset })` | every 15 s while the queue is busy; `placeholderData: keepPreviousData` |
| Article | `engineKey(base, 'article', id)` | never (articles are immutable) |
| Recipes | `engineKey(base, 'recipes')` | after save/reload mutations |
| Proxies | `engineKey(base, 'proxies')` | every 10 s on the Settings screen |

The engine has no event stream, so the UI polls. Polling is cheap (local HTTP, small JSON) and only runs for mounted queries. If polling becomes a problem, add an SSE endpoint in the engine (§7) and swap `refetchInterval` for invalidation on events, as eay-workspace does with `subscribeGatewayEvents`.

### 5.4 Mutations

| Action | Call | On success |
|---|---|---|
| Scrape provider | `POST /scrape/provider/:id` | toast `queued` / `already queued`; invalidate `queue` |
| Scrape URL | `POST /scrape/url` | show the article; invalidate `articles`, `health` |
| Crawl | `POST /crawl` | toast with job id; invalidate `queue` |
| Save recipe | `POST /recipes` | invalidate `recipes` |
| Reload recipes | `POST /recipes/reload` | toast count; invalidate `recipes` |

`POST /scrape/url` runs inline and can take tens of seconds on JS pages. Show progress in the button and keep the form usable.

### 5.5 Types

`types/engine.ts` mirrors engine JSON by hand (`Article`, `Recipe`, `QueueStats`, `DeadJob`, `ProxyStatus`, `JobKind`). Dates arrive as RFC 3339 strings. Keep field names in `snake_case` as the engine sends them; do not map to camelCase.

`JobKind` is a tagged union: `Provider { provider_id }`, `Url { url, recipe_id }`, `Crawl { target, max_depth, max_pages, recipe_id }`.

## 6. Engine integration

### 6.1 Sidecar lifecycle (`src-tauri/src/lib.rs`)

Copied from eay-workspace `spawn_eay_core`, with two changes: a free port instead of a fixed one, and app-owned data paths.

1. On setup, bind `127.0.0.1:0` to get a free port, then release it.
2. Spawn `eay-scraper` with:
   ```
   --db <app_data>/scraper.sqlite
   --recipes <app_data>/recipes
   --proxy <from settings, comma separated>
   --workers <from settings>
   daemon --host 127.0.0.1 --port <port> --interval <from settings>
   ```
   and env `EAY_THREADS_TOKEN`, `EAY_INSTAGRAM_TOKEN` (and any future channel token) from settings.
3. Pipe stdout/stderr to the app log; keep the last error for `get_engine_info`.
4. On `RunEvent::Exit`, kill the child.
5. `restart_engine` command: kill and respawn with current settings. Used after Settings changes.

`<app_data>` is Tauri's `app_data_dir()`. On first run, copy `resources/recipes/*.yaml` into `<app_data>/recipes` and never overwrite user files afterwards.

### 6.2 Commands exposed to the UI

| Command | Returns |
|---|---|
| `get_engine_info` | `{ port, managed, version, error, data_dir }` |
| `restart_engine` | same as above after respawn |
| `get_settings` / `save_settings` | app settings (§6.4) |
| `open_data_dir` | opens the folder in Finder/Explorer |

### 6.3 Packaging the binary

- Engine CI builds `eay-scraper` for `aarch64-apple-darwin`, `x86_64-apple-darwin`, `x86_64-pc-windows-msvc`, `x86_64-unknown-linux-gnu` on each `v*` tag and uploads them to the GitHub release.
- App CI downloads the asset for each matrix target into `src-tauri/binaries/eay-scraper-<triple>[.exe]`, like eay-workspace does for `eay-core`. Pin the engine version in the workflow (not "latest") so an app release always rebuilds with the same engine.
- `scripts/prepare-sidecar.cjs` for local dev: use `EAY_SCRAPER_BIN`, else `../eay-engine-scraper/target/release/eay-scraper`.
- Headless rendering uses the user's installed Chrome. If none is found, the engine already falls back to HTTP; the Sources screen shows a warning on `requires_js` recipes.

### 6.4 Settings

Stored by the Tauri shell in `<app_data>/settings.json` and turned into args/env on spawn. Not sent through the engine API, because the engine reads them only at startup.

| Setting | Engine input |
|---|---|
| Proxies | `--proxy` |
| Workers | `--workers` |
| Scrape interval | `daemon --interval` |
| Threads / Instagram tokens | `EAY_THREADS_TOKEN`, `EAY_INSTAGRAM_TOKEN` env |

Tokens are secrets: keep them out of `localStorage` and logs. Store them in the OS keychain (`keyring` crate) and keep only a "set / not set" flag in `settings.json`.

### 6.5 Security

- The engine binds to `127.0.0.1` only.
- The engine currently uses `CorsLayer::permissive()`, which lets any web page in the user's browser call the local API and, for example, save a recipe. Restrict CORS to the app origins (`tauri://localhost`, `http://tauri.localhost`, `https://tauri.localhost`, dev `http://localhost:1420`), configurable by flag, before the first app release.

## 7. Engine changes needed

| # | Change | Why |
|---|---|---|
| 1 | Release workflow: build and upload `eay-scraper` per OS on tags | The app bundles it |
| 2 | `--cors-origin` flag, default to local app origins | §6.5 |
| 3 | `/health` returns the real crate version | Shown in the status bar; currently hardcoded `0.1.0` |
| 4 | `GET /api/v1/articles` returns `{ items, total }` and accepts `q` (title/text search) | Paging and search on the Articles screen |
| 5 | `POST /api/v1/queue/dead/:id/retry` | Retry button on the Queue screen |
| 6 | `DELETE /api/v1/recipes/:id` | Delete in the Sources editor |
| 7 | Optional: `GET /api/v1/events` (SSE: job started/finished/failed, article saved) | Replace polling (§5.3) |

Items 1–3 block the first release. 4–6 can ship with the screens that need them. 7 is later.

## 8. Testing

- `lib/engine/*`: unit tests with a stubbed `fetch`, including the `{ error }` failure shape.
- Components: `renderWithEngine(ui, { routes })` wraps `QueryClientProvider`, `MemoryRouter` and a fixed `EngineContext`; `mockEngine({ 'GET /api/v1/queue': { body: {...} } })` fails on unmocked calls. Same helpers as eay-workspace `src/test/render.tsx`.
- Tauri shell: a Rust test for building the spawn args from settings.
- Manual smoke per release: install, first run copies recipes, "Scrape now" on one provider, article appears, quit leaves no `eay-scraper` process.

## 9. Releases and updates

Copy from eay-workspace: `createUpdaterArtifacts`, minisign key, `latest.json` from `scripts/latest-json.cjs`, macOS signing and notarization, then re-sign and rebuild `.app.tar.gz`. Release order is engine tag first, then app tag pinned to that engine version.
