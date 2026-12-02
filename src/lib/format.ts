import type { JobKind } from '../types/engine';

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDateTime(iso);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function extractHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function formatJobKindLabel(kind: JobKind): { label: string; detail: string } {
  switch (kind.type) {
    case 'Provider':
      return {
        label: 'Provider',
        detail: kind.provider_id,
      };
    case 'Url':
      return {
        label: 'URL',
        detail: kind.recipe_id ? `${kind.url} (${kind.recipe_id})` : kind.url,
      };
    case 'Crawl':
      return {
        label: 'Crawl',
        detail: `${kind.target} · depth ${kind.max_depth} · max ${kind.max_pages} pages`,
      };
  }
}

export function maskProxyCredentials(proxyUrl: string): string {
  try {
    const parsed = new URL(proxyUrl);
    if (parsed.username || parsed.password) {
      parsed.username = '***';
      parsed.password = '***';
    }
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return proxyUrl;
  }
}
