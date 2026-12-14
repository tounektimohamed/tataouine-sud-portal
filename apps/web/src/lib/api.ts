const SERVER_API_BASE = process.env.API_INTERNAL_URL || 'http://127.0.0.1:4000';

export function getApiBase(): string {
  if (typeof window === 'undefined') {
    return `${SERVER_API_BASE}/api/v1`;
  }
  return '/api/v1';
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { token?: string; tags?: string[]; revalidate?: number } = {}
): Promise<T> {
  const { token, headers, tags, revalidate, ...rest } = options;
  const isServer = typeof window === 'undefined';
  const method = (rest.method || 'GET').toUpperCase();
  const url = `${getApiBase()}${path.startsWith('/') ? path : `/${path}`}`;

  const fetchInit: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {
    ...rest,
    credentials: 'include',
    headers: {
      ...(rest.body && !(rest.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  };

  if (isServer && method === 'GET' && !token && !path.includes('preview')) {
    fetchInit.next = {
      revalidate: revalidate ?? 300,
      tags: tags ?? ['cms'],
    };
  } else {
    fetchInit.cache = 'no-store';
  }

  const resp = await fetch(url, fetchInit);

  if (!resp.ok) {
    let message = `Erreur HTTP ${resp.status}`;
    try {
      const errJson = await resp.json();
      message = errJson.error || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return resp.json() as Promise<T>;
}
