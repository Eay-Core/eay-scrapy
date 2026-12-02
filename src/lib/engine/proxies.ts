import type { ProxyStatus } from '../../types/engine';
import { engineFetch } from './http';

export function listProxies(base: string, signal?: AbortSignal): Promise<ProxyStatus[]> {
  return engineFetch<ProxyStatus[]>(base, '/api/v1/proxies', { signal });
}
