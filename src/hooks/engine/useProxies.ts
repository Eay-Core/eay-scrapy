import { useQuery } from '@tanstack/react-query';
import { listProxies } from '../../lib/engine/proxies';
import { engineKey, useEngine } from './EngineContext';

export function useProxies() {
  const { base, status } = useEngine();

  return useQuery({
    queryKey: engineKey(base, 'proxies'),
    queryFn: ({ signal }) => listProxies(base, signal),
    enabled: status === 'ready',
    refetchInterval: 10_000,
  });
}
