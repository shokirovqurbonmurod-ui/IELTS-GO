import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { AuthTokens, AuthUser } from '@ea/shared';
import { apiFetch, ApiError } from './api';
import { config } from './config';
import { ACCESS_COOKIE, REFRESH_COOKIE, accessCookieMaxAge, cookieBase } from './cookies';
import { LOCALE_COOKIE } from '@/i18n';

export type SessionUser = AuthUser & { permissions: string[] };

export async function setAuthCookies(tokens: AuthTokens, locale?: string) {
  const jar = await cookies();
  const base = cookieBase(config.cookieSecure);
  jar.set(ACCESS_COOKIE, tokens.accessToken, { ...base, maxAge: accessCookieMaxAge(tokens.accessTokenExpiresIn) });
  jar.set(REFRESH_COOKIE, tokens.refreshToken, { ...base, expires: new Date(tokens.refreshTokenExpiresAt) });
  if (locale) jar.set(LOCALE_COOKIE, locale, { ...base, httpOnly: false, maxAge: 60 * 60 * 24 * 365 });
}

export async function clearAuthCookies() {
  const jar = await cookies();
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

/** Current user for this request (memoised per render with React cache). */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  if (!jar.get(ACCESS_COOKIE)) return null;
  try {
    return await apiFetch<SessionUser>('/auth/me');
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
});

/** Use in private layouts/pages: guarantees a user or redirects to /login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}
