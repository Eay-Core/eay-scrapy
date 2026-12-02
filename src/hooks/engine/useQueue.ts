import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getQueueStats, listDeadJobs, retryDeadJob } from '../../lib/engine/queue';
import { engineKey, useEngine } from './EngineContext';

export function useQueueStats() {
  const { base, status } = useEngine();

  return useQuery({
    queryKey: engineKey(base, 'queue'),
    queryFn: ({ signal }) => getQueueStats(base, signal),
    enabled: status === 'ready',
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && (data.pending > 0 || data.leased > 0)) {
        return 3_000;
      }
      return 15_000;
    },
  });
}

export function useDeadJobs() {
  const { base, status } = useEngine();

  return useQuery({
    queryKey: engineKey(base, 'queue', 'dead'),
    queryFn: ({ signal }) => listDeadJobs(base, signal),
    enabled: status === 'ready',
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
  });
}

export function useRetryDeadJob() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => retryDeadJob(base, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'queue') });
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'queue', 'dead') });
    },
  });
}
