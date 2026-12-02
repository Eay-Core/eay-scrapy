import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getArticle, listArticles } from '../../lib/engine/articles';
import type { ArticleListParams } from '../../types/engine';
import { engineKey, useEngine } from './EngineContext';
import { useQueueStats } from './useQueue';

export function useArticles(params: ArticleListParams) {
  const { base, status } = useEngine();
  const queueQuery = useQueueStats();
  const isQueueBusy = Boolean(
    queueQuery.data && (queueQuery.data.pending > 0 || queueQuery.data.leased > 0),
  );

  return useQuery({
    queryKey: engineKey(base, 'articles', {
      provider: params.provider ?? '',
      q: params.q ?? '',
      limit: params.limit ?? 20,
      offset: params.offset ?? 0,
    }),
    queryFn: ({ signal }) => listArticles(base, params, signal),
    enabled: status === 'ready',
    placeholderData: keepPreviousData,
    refetchInterval: isQueueBusy ? 15_000 : false,
  });
}

export function useArticle(id: string | null) {
  const { base, status } = useEngine();

  return useQuery({
    queryKey: engineKey(base, 'article', id),
    queryFn: ({ signal }) => getArticle(base, id!, signal),
    enabled: status === 'ready' && Boolean(id),
    staleTime: Infinity,
    gcTime: 1000 * 60 * 30,
  });
}
