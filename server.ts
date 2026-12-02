import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Article,
  DeadJob,
  ProxyStatus,
  QueueStats,
  Recipe,
  RecipeMode,
} from './src/types/engine.ts';
import type { AppSettings, SaveSettingsInput } from './src/types/settings.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const ENGINE_VERSION = '0.4.2';

const startedAt = Date.now();
let jobSequence = 100;
let articleSequence = 200;

function nextId(prefix: string): string {
  jobSequence += 1;
  return `${prefix}_${jobSequence}`;
}

function stripHtmlToText(html: string): { title: string | null; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? titleMatch[1].replace(/\s+/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim()
    : null;

  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');

  const paragraphs = Array.from(withoutScripts.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
    .map((m) =>
      m[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((p) => p.length > 35);

  if (paragraphs.length > 0) {
    return { title, text: paragraphs.slice(0, 12).join('\n\n') };
  }

  const plain = withoutScripts
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2400);

  return { title, text: plain };
}

function isSafeExternalUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// Initial state seeded to represent a realistic local eay-scraper SQLite + YAML state
const recipesStore = new Map<string, Recipe>([
  [
    'ars-technica',
    {
      id: 'ars-technica',
      name: 'Ars Technica',
      base_url: 'https://arstechnica.com',
      feed_url: 'https://feeds.arstechnica.com/arstechnica/index',
      category: 'Technology',
      country: 'US',
      mode: 'rss',
      requires_js: false,
      enabled: true,
      rate_limit_ms: 1200,
      selectors: { title: 'article h1', content: '.article-content p' },
      updated_at: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    },
  ],
  [
    'reuters-tech',
    {
      id: 'reuters-tech',
      name: 'Reuters Technology',
      base_url: 'https://www.reuters.com/technology/',
      feed_url: null,
      category: 'Business',
      country: 'UK',
      mode: 'html',
      requires_js: true,
      enabled: true,
      rate_limit_ms: 2500,
      selectors: { title: 'h1[data-testid="Heading"]', content: 'div[data-testid="paragraph"]' },
      updated_at: new Date(Date.now() - 1000 * 60 * 115).toISOString(),
    },
  ],
  [
    'hacker-news-front',
    {
      id: 'hacker-news-front',
      name: 'Hacker News Digest',
      base_url: 'https://news.ycombinator.com',
      feed_url: 'https://hnrss.org/frontpage',
      category: 'Engineering',
      country: 'US',
      mode: 'api',
      requires_js: false,
      enabled: true,
      rate_limit_ms: 800,
      updated_at: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    },
  ],
  [
    'nikkei-asia',
    {
      id: 'nikkei-asia',
      name: 'Nikkei Asia Markets',
      base_url: 'https://asia.nikkei.com',
      feed_url: 'https://asia.nikkei.com/sitemap.xml',
      category: 'Markets',
      country: 'JP',
      mode: 'sitemap',
      requires_js: true,
      enabled: true,
      rate_limit_ms: 3000,
      selectors: { title: 'h1.article-header__title', content: '#article-body-preview p' },
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    },
  ],
  [
    'kompas-tekno',
    {
      id: 'kompas-tekno',
      name: 'Kompas Tekno',
      base_url: 'https://tekno.kompas.com',
      feed_url: 'https://tekno.kompas.com/rss',
      category: 'Technology',
      country: 'ID',
      mode: 'rss',
      requires_js: false,
      enabled: false,
      rate_limit_ms: 1500,
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    },
  ],
]);

const articlesStore: Article[] = [
  {
    id: 'art_101',
    provider_id: 'ars-technica',
    provider_name: 'Ars Technica',
    url: 'https://arstechnica.com/information-technology/2026/11/sqlite-wal-checkpoint-tuning/',
    title: 'Inside SQLite WAL checkpoint tuning for embedded local-first daemons',
    author: 'Elena Vance',
    summary:
      'How single-binary desktop tools achieve predictable write latency under concurrent worker queues using WAL mode and busy timeouts.',
    content:
      'Local-first developer tools increasingly embed SQLite directly inside a background sidecar process rather than deploying a separate database server. When a job queue and an article archive share the same database file, write contention becomes the dominant factor in tail latency.\n\nEnabling Write-Ahead Logging (WAL) allows readers in the HTTP API layer to query paginated article lists without blocking background scraper workers that commit new documents. Setting synchronous=NORMAL and tuning wal_autocheckpoint prevents multi-second stalls during bulk domain crawls.\n\nCombined with deterministic connection pooling and short write transactions, embedded SQLite comfortably handles thousands of scraped articles per hour on consumer laptops with negligible memory overhead.',
    language: 'en',
    category: 'Technology',
    country: 'US',
    published_at: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
    scraped_at: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
    word_count: 118,
    metadata: { extraction_mode: 'rss', http_status: 200 },
  },
  {
    id: 'art_102',
    provider_id: 'reuters-tech',
    provider_name: 'Reuters Technology',
    url: 'https://www.reuters.com/technology/semiconductor-packaging-capacity-2026-12-01/',
    title: 'Advanced semiconductor packaging lines expand across Southeast Asia',
    author: 'Marcus Tan',
    summary:
      'Foundries and OSAT suppliers are committing new capital to 2.5D interposer assembly lines to relieve AI accelerator bottlenecks.',
    content:
      'Semiconductor supply chains across Malaysia, Singapore, and Vietnam are adding high-density substrate and advanced packaging capacity ahead of next-generation server processor launches.\n\nIndustry executives note that wafer fabrication is no longer the sole constraint; thermal testing and high-bandwidth memory bonding lines now dictate delivery schedules for hyperscale cloud deployments.\n\nNew facilities scheduled to come online over the next four quarters will prioritize automated optical inspection and lower-power wafer-level fan-out processes.',
    language: 'en',
    category: 'Business',
    country: 'UK',
    published_at: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
    scraped_at: new Date(Date.now() - 1000 * 60 * 52).toISOString(),
    word_count: 86,
    metadata: { extraction_mode: 'html', rendered_js: true },
  },
  {
    id: 'art_103',
    provider_id: 'hacker-news-front',
    provider_name: 'Hacker News Digest',
    url: 'https://news.ycombinator.com/item?id=42918402',
    title: 'Designing resilient HTTP retry queues with exponential jitter and dead-letter inspection',
    author: 'Kenji Sato',
    summary:
      'Practical lessons from operating polite web crawlers: per-domain rate limiters, Retry-After headers, and clean dead-letter replay.',
    content:
      'When scraping heterogeneous news sources, transient failures are routine: upstream TLS resets, CDN rate limits, and intermittent 502 responses from origin proxies. Treating every error identically leads to noisy retry storms.\n\nA disciplined queue separates retryable transport errors from permanent 404 or schema failures. Jobs that exhaust their retry budget move into a dead-letter table preserving their full JobKind payload and last error message.\n\nExposing a single POST endpoint to replay dead jobs after fixing a CSS selector or rotating a degraded proxy turns failure recovery into a one-click operation.',
    language: 'en',
    category: 'Engineering',
    country: 'US',
    published_at: new Date(Date.now() - 1000 * 60 * 145).toISOString(),
    scraped_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    word_count: 98,
    metadata: { extraction_mode: 'api', http_status: 200 },
  },
  {
    id: 'art_104',
    provider_id: 'nikkei-asia',
    provider_name: 'Nikkei Asia Markets',
    url: 'https://asia.nikkei.com/Business/Tech/grid-scale-battery-storage-japan-2026',
    title: 'Grid-scale lithium iron phosphate storage projects accelerate across Kyushu',
    author: 'Haruka Takahashi',
    summary:
      'Regional utilities are pairing high solar penetration with multi-hour LFP storage installations to curb daytime curtailment.',
    content:
      'Power operators in southern Japan have approved twelve new utility-scale battery substations aimed at absorbing midday photovoltaic surpluses and dispatching power during evening peak demand.\n\nLower cell costs and streamlined interconnection rules have shortened project commissioning timelines from three years to under eighteen months.\n\nAnalysts expect regional storage capacity to more than triple by 2028 as industrial buyers sign long-term renewable balancing agreements.',
    language: 'en',
    category: 'Markets',
    country: 'JP',
    published_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    scraped_at: new Date(Date.now() - 1000 * 60 * 195).toISOString(),
    word_count: 72,
    metadata: { extraction_mode: 'sitemap', rendered_js: true },
  },
  {
    id: 'art_105',
    provider_id: 'ars-technica',
    provider_name: 'Ars Technica',
    url: 'https://arstechnica.com/science/2026/11/open-weather-satellite-telemetry/',
    title: 'Open-access meteorological satellites double high-resolution ocean wind coverage',
    author: 'Claire Donovan',
    summary:
      'Newly calibrated scatterometer feeds are helping maritime routing teams cut fuel consumption across Pacific corridors.',
    content:
      'A consortium of meteorological agencies has opened real-time access to dual-frequency scatterometer datasets, doubling the revisit frequency over major trans-Pacific shipping lanes.\n\nCommercial routing models ingest the higher-cadence surface wind vectors every three hours, improving storm-avoidance accuracy and trimming vessel fuel burn by an estimated 3 to 5 percent on winter crossings.\n\nResearchers also expect the continuous archive to refine coastal upwelling forecasts used by fisheries and offshore wind operators.',
    language: 'en',
    category: 'Technology',
    country: 'US',
    published_at: new Date(Date.now() - 1000 * 60 * 390).toISOString(),
    scraped_at: new Date(Date.now() - 1000 * 60 * 350).toISOString(),
    word_count: 79,
    metadata: { extraction_mode: 'rss', http_status: 200 },
  },
];

const queueStats: QueueStats = {
  pending: 0,
  leased: 0,
  done: 142,
  dead: 2,
};

const activeProviderJobs = new Set<string>();

const deadJobsStore: DeadJob[] = [
  {
    id: 'job_94',
    kind: {
      type: 'Provider',
      provider_id: 'nikkei-asia',
    },
    attempts: 5,
    last_error: 'HTTP 429 Too Many Requests: rate limit exceeded via proxy-sg-02',
    failed_at: new Date(Date.now() - 1000 * 60 * 34).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
  },
  {
    id: 'job_97',
    kind: {
      type: 'Crawl',
      target: 'https://docs.example.org/guides',
      max_depth: 2,
      max_pages: 50,
      recipe_id: null,
    },
    attempts: 3,
    last_error: 'TLS handshake timeout after 15000ms while fetching sitemap index',
    failed_at: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 130).toISOString(),
  },
];

let hostSettings: AppSettings = {
  proxies: [
    'http://user:secret@proxy-sg-01.internal:8080',
    'http://user:secret@proxy-eu-02.internal:8080',
    'socks5://proxy-us-03.internal:1080',
  ],
  workers: 4,
  scrape_interval_seconds: 900,
  threads_token_set: true,
  instagram_token_set: false,
  data_dir: '~/.local/share/eay-scrapy',
};

let proxyPool: ProxyStatus[] = buildProxyPool(hostSettings.proxies);

function buildProxyPool(urls: string[]): ProxyStatus[] {
  const now = new Date().toISOString();
  return urls.map((url, index) => ({
    url,
    status: index === 1 ? 'degraded' : 'healthy',
    latency_ms: index === 1 ? 412 : 68 + index * 24,
    success_count: 340 - index * 55,
    failure_count: index === 1 ? 14 : 2,
    last_checked_at: now,
    last_error: index === 1 ? 'Elevated response latency (>350ms)' : null,
  }));
}

function scheduleBackgroundJob(label: string, onComplete?: () => void) {
  queueStats.pending += 1;

  setTimeout(() => {
    if (queueStats.pending > 0) queueStats.pending -= 1;
    queueStats.leased += 1;

    setTimeout(() => {
      if (queueStats.leased > 0) queueStats.leased -= 1;
      queueStats.done += 1;
      activeProviderJobs.delete(label);
      onComplete?.();
    }, 2400);
  }, 1100);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Readiness & Health
app.get('/readyz', (_req: Request, res: Response) => {
  res.json({ ready: true });
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    version: ENGINE_VERSION,
    article_count: articlesStore.length,
    recipe_count: recipesStore.size,
    chrome_available: false,
    uptime_seconds: Math.floor((Date.now() - startedAt) / 1000),
  });
});

// Articles
app.get('/api/v1/articles', (req: Request, res: Response) => {
  const provider = typeof req.query.provider === 'string' ? req.query.provider.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit ?? '20'), 10) || 20));
  const offset = Math.max(0, Number.parseInt(String(req.query.offset ?? '0'), 10) || 0);

  let filtered = articlesStore;
  if (provider) {
    filtered = filtered.filter((a) => a.provider_id === provider);
  }
  if (q) {
    filtered = filtered.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        a.provider_name.toLowerCase().includes(q) ||
        (a.author ?? '').toLowerCase().includes(q),
    );
  }

  const items = filtered.slice(offset, offset + limit);
  res.json({
    items,
    total: filtered.length,
    limit,
    offset,
  });
});

app.get('/api/v1/articles/:id', (req: Request, res: Response) => {
  const article = articlesStore.find((a) => a.id === req.params.id);
  if (!article) {
    res.status(404).json({ error: `Article '${req.params.id}' not found` });
    return;
  }
  res.json(article);
});

// Recipes
app.get('/api/v1/recipes', (_req: Request, res: Response) => {
  res.json(Array.from(recipesStore.values()));
});

app.post('/api/v1/recipes', (req: Request, res: Response) => {
  const body = req.body as Partial<Recipe>;
  if (!body.id || !body.name || !body.base_url) {
    res.status(400).json({ error: 'id, name, and base_url are required' });
    return;
  }
  const validModes: RecipeMode[] = ['rss', 'html', 'sitemap', 'api', 'social'];
  const mode: RecipeMode =
    body.mode && validModes.includes(body.mode) ? body.mode : 'rss';

  const saved: Recipe = {
    id: String(body.id).trim(),
    name: String(body.name).trim(),
    base_url: String(body.base_url).trim(),
    feed_url: body.feed_url ? String(body.feed_url).trim() : null,
    category: String(body.category ?? 'General').trim() || 'General',
    country: String(body.country ?? 'US').trim().toUpperCase() || 'US',
    mode,
    requires_js: Boolean(body.requires_js),
    enabled: body.enabled !== false,
    rate_limit_ms: Math.max(0, Number(body.rate_limit_ms ?? 1500) || 1500),
    selectors: body.selectors,
    updated_at: new Date().toISOString(),
  };

  recipesStore.set(saved.id, saved);
  res.status(200).json(saved);
});

app.delete('/api/v1/recipes/:id', (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!recipesStore.has(id)) {
    res.status(404).json({ error: `Recipe '${id}' not found` });
    return;
  }
  recipesStore.delete(id);
  res.status(204).end();
});

app.post('/api/v1/recipes/reload', (_req: Request, res: Response) => {
  res.json({ loaded: recipesStore.size });
});

// Scrape & Crawl
app.post('/api/v1/scrape/provider/:id', (req: Request, res: Response) => {
  const providerId = String(req.params.id);
  const recipe = recipesStore.get(providerId);
  if (!recipe) {
    res.status(404).json({ error: `Unknown provider recipe '${providerId}'` });
    return;
  }

  if (activeProviderJobs.has(providerId)) {
    res.json({
      status: 'already_queued',
      job_id: `job_active_${providerId}`,
      provider_id: providerId,
    });
    return;
  }

  const jobId = nextId('job');
  activeProviderJobs.add(providerId);
  scheduleBackgroundJob(providerId, () => {
    articleSequence += 1;
    const now = new Date().toISOString();
    articlesStore.unshift({
      id: `art_${articleSequence}`,
      provider_id: recipe.id,
      provider_name: recipe.name,
      url: `${recipe.base_url.replace(/\/$/, '')}/dispatch/${articleSequence}`,
      title: `${recipe.name}: Latest scheduled scrape update (#${articleSequence})`,
      author: `${recipe.name} Desk`,
      summary: `Freshly fetched via ${recipe.mode.toUpperCase()} provider job ${jobId}.`,
      content: `Automated provider sweep completed for ${recipe.name} (${recipe.base_url}) using mode "${recipe.mode}".\n\nRate limit was respected at ${recipe.rate_limit_ms}ms per request. Extracted document stored in the local article index and immediately available via GET /api/v1/articles.`,
      language: 'en',
      category: recipe.category,
      country: recipe.country,
      published_at: now,
      scraped_at: now,
      word_count: 42,
      metadata: { job_id: jobId, extraction_mode: recipe.mode },
    });
  });

  res.status(202).json({
    status: 'queued',
    job_id: jobId,
    provider_id: providerId,
  });
});

app.post('/api/v1/scrape/url', async (req: Request, res: Response) => {
  const { url, recipe_id, render_js } = req.body as {
    url?: string;
    recipe_id?: string;
    render_js?: boolean;
  };

  if (!url || typeof url !== 'string') {
    res.status(400).json({ error: 'url is required' });
    return;
  }

  const parsed = isSafeExternalUrl(url);
  if (!parsed) {
    res.status(400).json({ error: 'Please provide a valid public http:// or https:// URL' });
    return;
  }

  const matchedRecipe = recipe_id ? recipesStore.get(recipe_id) : undefined;
  let extractedTitle = `Extracted page from ${parsed.hostname}`;
  let extractedContent = '';
  let fetchNote = 'live_http';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: {
        'user-agent': 'EAY-Scraper/0.4.2 (+https://github.com/Eay-Core/eay-engine-scraper)',
        accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
      },
    });
    clearTimeout(timer);

    if (response.ok) {
      const html = await response.text();
      const parsedDoc = stripHtmlToText(html);
      if (parsedDoc.title) extractedTitle = parsedDoc.title;
      extractedContent = parsedDoc.text;
    } else {
      fetchNote = `http_${response.status}`;
    }
  } catch {
    fetchNote = 'offline_fallback';
  }

  if (!extractedContent || extractedContent.length < 30) {
    extractedContent = `Fetched ${parsed.toString()} using the on-demand URL extractor.\n\nThe remote host returned limited static HTML or restricted automated access (${fetchNote}). You can configure a dedicated recipe with custom CSS selectors or enable headless JS rendering for dynamic pages.`;
  }

  articleSequence += 1;
  const now = new Date().toISOString();
  const wordCount = extractedContent.split(/\s+/).filter(Boolean).length;

  const article: Article = {
    id: `art_${articleSequence}`,
    provider_id: matchedRecipe?.id ?? 'ad-hoc',
    provider_name: matchedRecipe?.name ?? parsed.hostname.replace(/^www\./, ''),
    url: parsed.toString(),
    title: extractedTitle,
    author: null,
    summary: extractedContent.slice(0, 180) + (extractedContent.length > 180 ? '...' : ''),
    content: extractedContent,
    language: 'en',
    category: matchedRecipe?.category ?? 'On-demand',
    country: matchedRecipe?.country ?? null,
    published_at: now,
    scraped_at: now,
    word_count: wordCount,
    metadata: {
      source: fetchNote,
      render_js: Boolean(render_js),
      recipe_id: matchedRecipe?.id ?? 'auto',
    },
  };

  articlesStore.unshift(article);
  res.status(200).json(article);
});

app.post('/api/v1/crawl', (req: Request, res: Response) => {
  const { target, max_depth, max_pages } = req.body as {
    target?: string;
    max_depth?: number;
    max_pages?: number;
  };

  if (!target || typeof target !== 'string') {
    res.status(400).json({ error: 'target URL is required' });
    return;
  }

  const parsed = isSafeExternalUrl(target);
  if (!parsed) {
    res.status(400).json({ error: 'target must be a valid public http:// or https:// URL' });
    return;
  }

  const jobId = nextId('crawl');
  scheduleBackgroundJob(jobId, () => {
    articleSequence += 1;
    const now = new Date().toISOString();
    articlesStore.unshift({
      id: `art_${articleSequence}`,
      provider_id: 'crawler',
      provider_name: parsed.hostname.replace(/^www\./, ''),
      url: parsed.toString(),
      title: `Domain crawl snapshot: ${parsed.hostname}`,
      author: null,
      summary: `Completed crawl job ${jobId} (depth ${max_depth ?? 2}, cap ${max_pages ?? 40} pages).`,
      content: `Domain crawl completed for ${parsed.toString()} under job ${jobId}.\n\nCrawl bounds: max_depth=${max_depth ?? 2}, max_pages=${max_pages ?? 40}. Discovered pages were normalized and indexed into the article store.`,
      language: 'en',
      category: 'Crawl',
      country: null,
      published_at: now,
      scraped_at: now,
      word_count: 34,
      metadata: { job_id: jobId, max_depth: max_depth ?? 2, max_pages: max_pages ?? 40 },
    });
  });

  res.status(202).json({
    job_id: jobId,
    status: 'queued',
  });
});

// Queue & Dead letters
app.get('/api/v1/queue', (_req: Request, res: Response) => {
  res.json({
    ...queueStats,
    dead: deadJobsStore.length,
  });
});

app.get('/api/v1/queue/dead', (_req: Request, res: Response) => {
  res.json(deadJobsStore);
});

app.post('/api/v1/queue/dead/:id/retry', (req: Request, res: Response) => {
  const index = deadJobsStore.findIndex((job) => job.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: `Dead job '${req.params.id}' not found` });
    return;
  }
  const [removed] = deadJobsStore.splice(index, 1);
  queueStats.dead = deadJobsStore.length;
  scheduleBackgroundJob(removed.id);

  res.status(200).json({
    id: removed.id,
    status: 'requeued',
  });
});

// Proxies
app.get('/api/v1/proxies', (_req: Request, res: Response) => {
  const now = new Date().toISOString();
  proxyPool = proxyPool.map((p) => ({
    ...p,
    last_checked_at: now,
  }));
  res.json(proxyPool);
});

// Host bridge routes (used in browser mode; Tauri shell uses native invoke() commands)
app.get('/api/v1/_host/engine-info', (_req: Request, res: Response) => {
  res.json({
    port: PORT,
    managed: true,
    version: ENGINE_VERSION,
    error: null,
    data_dir: hostSettings.data_dir,
  });
});

app.get('/api/v1/_host/settings', (_req: Request, res: Response) => {
  res.json(hostSettings);
});

app.put('/api/v1/_host/settings', (req: Request, res: Response) => {
  const input = req.body as Partial<SaveSettingsInput>;
  const proxies = Array.isArray(input.proxies)
    ? input.proxies.map((p) => String(p).trim()).filter(Boolean)
    : hostSettings.proxies;

  hostSettings = {
    ...hostSettings,
    proxies,
    workers: Math.max(1, Math.min(32, Number(input.workers ?? hostSettings.workers) || 4)),
    scrape_interval_seconds: Math.max(
      30,
      Number(input.scrape_interval_seconds ?? hostSettings.scrape_interval_seconds) || 900,
    ),
    threads_token_set: input.clear_threads_token
      ? false
      : input.threads_token
        ? true
        : hostSettings.threads_token_set,
    instagram_token_set: input.clear_instagram_token
      ? false
      : input.instagram_token
        ? true
        : hostSettings.instagram_token_set,
  };

  proxyPool = buildProxyPool(hostSettings.proxies);
  res.json(hostSettings);
});

app.post('/api/v1/_host/restart', (_req: Request, res: Response) => {
  proxyPool = buildProxyPool(hostSettings.proxies);
  res.json({
    port: PORT,
    managed: true,
    version: ENGINE_VERSION,
    error: null,
    data_dir: hostSettings.data_dir,
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EAY Scrapy server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
