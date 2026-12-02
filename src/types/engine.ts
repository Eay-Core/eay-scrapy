/**
 * TypeScript mirrors of eay-engine-scraper HTTP JSON contracts.
 * Field names intentionally stay in snake_case to match the engine payload directly.
 */

export type RecipeMode = 'rss' | 'html' | 'sitemap' | 'api' | 'social';

export interface Article {
  id: string;
  provider_id: string;
  provider_name: string;
  url: string;
  title: string;
  author: string | null;
  summary: string | null;
  content: string;
  language: string | null;
  category: string | null;
  country: string | null;
  published_at: string | null;
  scraped_at: string;
  word_count: number;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface ArticleListParams {
  provider?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export interface ArticleListResponse {
  items: Article[];
  total: number;
  limit: number;
  offset: number;
}

export interface RecipeSelectors {
  list_item?: string;
  link?: string;
  title?: string;
  content?: string;
  author?: string;
  published_at?: string;
}

export interface Recipe {
  id: string;
  name: string;
  base_url: string;
  feed_url?: string | null;
  category: string;
  country: string;
  mode: RecipeMode;
  requires_js: boolean;
  enabled: boolean;
  rate_limit_ms: number;
  selectors?: RecipeSelectors;
  updated_at: string;
}

export interface SaveRecipeInput {
  id: string;
  name: string;
  base_url: string;
  feed_url?: string | null;
  category: string;
  country: string;
  mode: RecipeMode;
  requires_js: boolean;
  enabled: boolean;
  rate_limit_ms: number;
  selectors?: RecipeSelectors;
}

export interface ReloadRecipesResponse {
  loaded: number;
}

export interface ScrapeProviderResponse {
  status: 'queued' | 'already_queued';
  job_id: string;
  provider_id: string;
}

export interface ScrapeUrlInput {
  url: string;
  recipe_id?: string;
  render_js?: boolean;
}

export interface CrawlInput {
  target: string;
  max_depth: number;
  max_pages: number;
  recipe_id?: string;
}

export interface CrawlResponse {
  job_id: string;
  status: 'queued';
}

export interface QueueStats {
  pending: number;
  leased: number;
  done: number;
  dead: number;
}

export type JobKind =
  | {
      type: 'Provider';
      provider_id: string;
    }
  | {
      type: 'Url';
      url: string;
      recipe_id: string | null;
    }
  | {
      type: 'Crawl';
      target: string;
      max_depth: number;
      max_pages: number;
      recipe_id: string | null;
    };

export interface DeadJob {
  id: string;
  kind: JobKind;
  attempts: number;
  last_error: string;
  failed_at: string;
  created_at: string;
}

export interface RetryDeadJobResponse {
  id: string;
  status: 'requeued';
}

export type ProxyHealthState = 'healthy' | 'degraded' | 'unhealthy';

export interface ProxyStatus {
  url: string;
  status: ProxyHealthState;
  latency_ms: number | null;
  success_count: number;
  failure_count: number;
  last_checked_at: string;
  last_error: string | null;
}

export interface ReadyResponse {
  ready: boolean;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  version: string;
  article_count: number;
  recipe_count: number;
  chrome_available: boolean;
  uptime_seconds: number;
}
