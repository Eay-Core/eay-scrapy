import type { Article, ArticleListParams, ArticleListResponse } from '../../types/engine';
import { buildQueryString, engineFetch } from './http';

export function listArticles(
  base: string,
  params: ArticleListParams = {},
  signal?: AbortSignal,
): Promise<ArticleListResponse> {
  const qs = buildQueryString({
    provider: params.provider,
    q: params.q,
    limit: params.limit,
    offset: params.offset,
  });
  return engineFetch<ArticleListResponse>(base, `/api/v1/articles${qs}`, { signal });
}

export function getArticle(base: string, id: string, signal?: AbortSignal): Promise<Article> {
  return engineFetch<Article>(base, `/api/v1/articles/${encodeURIComponent(id)}`, { signal });
}
