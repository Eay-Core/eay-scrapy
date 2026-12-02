export class EngineError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'EngineError';
    this.status = status;
  }
}

export async function engineFetch<T>(
  base: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const res = await fetch(`${normalizedBase}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...init.headers,
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorMessage =
      typeof body?.error === 'string' && body.error.trim().length > 0
        ? body.error
        : `HTTP ${res.status}`;
    throw new EngineError(errorMessage, res.status);
  }
  return body as T;
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}
