import 'server-only';
import { cookies } from 'next/headers';
import { config } from './config';
import { ACCESS_COOKIE } from './cookies';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public body: unknown,
  ) {
    super(`API ${status}: ${code}`);
  }
}

type Options = Omit<RequestInit, 'body'> & { body?: unknown; auth?: boolean };

/**
 * Server-side API client (BFF pattern): the browser never sees tokens or the API host.
 * Reads the httpOnly access cookie and forwards it as a Bearer token.
 */
export async function apiFetch<T>(path: string, { body, auth = true, headers, ...init }: Options = {}): Promise<T> {
  const h = new Headers(headers);
  h.set('accept', 'application/json');
  if (body !== undefined) h.set('content-type', 'application/json');
  if (auth) {
    const token = (await cookies()).get(ACCESS_COOKIE)?.value;
    if (token) h.set('authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}/api/v1${path}`, {
      ...init,
      headers: h,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'network', null);
  }

  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const d = data as { code?: string; issues?: { message: string }[] } | null;
    const code = res.status === 429 ? 'rateLimited' : (d?.code ?? d?.issues?.[0]?.message ?? 'unknown');
    throw new ApiError(res.status, code, data);
  }
  return data as T;
}

/** Like apiFetch but returns the raw Response (for streaming images through the BFF). */
export async function apiRaw(path: string, init: RequestInit = {}): Promise<Response> {
  const h = new Headers(init.headers);
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (token) h.set('authorization', `Bearer ${token}`);
  try {
    return await fetch(`${config.apiUrl}/api/v1${path}`, { ...init, headers: h, cache: 'no-store' });
  } catch {
    return new Response(JSON.stringify({ code: 'network' }), { status: 502, headers: { 'content-type': 'application/json' } });
  }
}
