import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getHostSettings, restartEngine, saveHostSettings } from '../../lib/tauri';
import type { SaveSettingsInput } from '../../types/settings';
import { engineKey, useEngine } from './EngineContext';

export function useHostSettings() {
  const { base, status } = useEngine();

  return useQuery({
    queryKey: engineKey(base, 'host-settings'),
    queryFn: () => getHostSettings(base),
    enabled: status === 'ready',
  });
}

export function useSaveHostSettings() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveSettingsInput) => saveHostSettings(base, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'host-settings') });
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'proxies') });
    },
  });
}

export function useRestartEngine() {
  const { base, reconnect } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => restartEngine(base),
    onSuccess: () => {
      reconnect();
      void queryClient.invalidateQueries({ queryKey: ['engine'] });
    },
  });
}
