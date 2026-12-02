import type { DeadJob, QueueStats, RetryDeadJobResponse } from '../../types/engine';
import { engineFetch } from './http';

export function getQueueStats(base: string, signal?: AbortSignal): Promise<QueueStats> {
  return engineFetch<QueueStats>(base, '/api/v1/queue', { signal });
}

export function listDeadJobs(base: string, signal?: AbortSignal): Promise<DeadJob[]> {
  return engineFetch<DeadJob[]>(base, '/api/v1/queue/dead', { signal });
}

export function retryDeadJob(base: string, id: string): Promise<RetryDeadJobResponse> {
  return engineFetch<RetryDeadJobResponse>(
    base,
    `/api/v1/queue/dead/${encodeURIComponent(id)}/retry`,
    { method: 'POST' },
  );
}
