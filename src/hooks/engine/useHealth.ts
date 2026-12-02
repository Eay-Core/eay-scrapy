import { useQuery } from '@tanstack/react-query';
import { getHealth } from '../../lib/engine/health';
import { engineKey, useEngine } from './EngineContext';

export function useHealth() {
  const { base, status } = useEngine();

  return useQuery({
    queryKey: engineKey(base, 'health'),
    queryFn: ({ signal }) => getHealth(base, signal),
    enabled: status === 'ready',
    refetchInterval: 10_000,
  });
}
