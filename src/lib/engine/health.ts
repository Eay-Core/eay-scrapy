import type { HealthResponse, ReadyResponse } from '../../types/engine';
import { engineFetch } from './http';

export function getReadyz(base: string, signal?: AbortSignal): Promise<ReadyResponse> {
  return engineFetch<ReadyResponse>(base, '/readyz', { signal });
}

export function getHealth(base: string, signal?: AbortSignal): Promise<HealthResponse> {
  return engineFetch<HealthResponse>(base, '/health', { signal });
}
