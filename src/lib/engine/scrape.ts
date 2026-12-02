import type {
  Article,
  CrawlInput,
  CrawlResponse,
  ScrapeProviderResponse,
  ScrapeUrlInput,
} from '../../types/engine';
import { engineFetch } from './http';

export function scrapeUrl(base: string, payload: ScrapeUrlInput): Promise<Article> {
  return engineFetch<Article>(base, '/api/v1/scrape/url', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function scrapeProvider(base: string, providerId: string): Promise<ScrapeProviderResponse> {
  return engineFetch<ScrapeProviderResponse>(
    base,
    `/api/v1/scrape/provider/${encodeURIComponent(providerId)}`,
    { method: 'POST' },
  );
}

export function startCrawl(base: string, payload: CrawlInput): Promise<CrawlResponse> {
  return engineFetch<CrawlResponse>(base, '/api/v1/crawl', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
