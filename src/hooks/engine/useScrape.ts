import { useMutation, useQueryClient } from '@tanstack/react-query';
import { scrapeProvider, scrapeUrl, startCrawl } from '../../lib/engine/scrape';
import type { CrawlInput, ScrapeUrlInput } from '../../types/engine';
import { engineKey, useEngine } from './EngineContext';

export function useScrapeProvider() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (providerId: string) => scrapeProvider(base, providerId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'queue') });
    },
  });
}

export function useScrapeUrl() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ScrapeUrlInput) => scrapeUrl(base, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'articles') });
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'health') });
    },
  });
}

export function useStartCrawl() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CrawlInput) => startCrawl(base, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'queue') });
    },
  });
}
