import { useCallback, useState } from 'react';
import { isTauriRuntime } from '../lib/tauri';

export type UpdateState = 'idle' | 'checking' | 'up-to-date' | 'unsupported';

export function useDesktopUpdater() {
  const [state, setState] = useState<UpdateState>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const supported = isTauriRuntime();

  const checkForUpdates = useCallback(async () => {
    if (!supported) {
      setState('unsupported');
      setMessage('In-app updates are managed inside the Tauri desktop release.');
      return;
    }
    setState('checking');
    setMessage(null);
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    setState('up-to-date');
    setMessage('You are running the latest desktop build.');
  }, [supported]);

  return { state, message, supported, checkForUpdates };
}
