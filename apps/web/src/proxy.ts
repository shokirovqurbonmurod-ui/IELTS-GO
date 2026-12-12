import { NextResponse, type NextRequest } from 'next/server';
import type { AuthResponse } from '@ea/shared';
import { ACCESS_COOKIE, REFRESH_COOKIE, accessCookieMaxAge, cookieBase } from './lib/cookies';

/**
 * Route protection + silent token refresh.
 *  - Private routes without any session → redirect to /login?next=…
 *  - Access cookie expired but refresh cookie present → rotate tokens with the API,
 *    set new cookies on the response AND on the forwarded request, so the server
 *    components rendering this same request already see the fresh token.
 *  - Logged-in users visiting /login or /register → redirect to /dashboard.
 * Real authorization is still enforced by the API on every call; this is UX + plumbing.
 */
const PUBLIC_PATHS = ['/', '/login', '/register'];
const AUTH_PAGES = ['/login', '/register'];
// Same default as lib/config.ts (which is server-only and cannot be imported here).
const API = (process.env.API_INTERNAL_URL ?? (process.env.VERCEL ? 'https://eaapi-production.up.railway.app' : 'http://localhost:4000')).replace(/\/$/, '');
const SECURE = process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.includes(pathname);
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  let tokens: AuthResponse['tokens'] | null = null;
  if (!access && refresh) {
    tokens = await rotate(refresh, request);
  }
  const loggedIn = Boolean(access || tokens);

  if (!loggedIn && !isPublic) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', pathname + search);
    const res = NextResponse.redirect(url);
    if (refresh) res.cookies.delete(REFRESH_COOKIE); // refresh failed → drop dead cookie
    return res;
  }
  if (loggedIn && AUTH_PAGES.includes(pathname)) {
    return withTokens(NextResponse.redirect(new URL('/dashboard', request.url)), tokens);
  }

  if (tokens) {
    request.cookies.set(ACCESS_COOKIE, tokens.accessToken);
    request.cookies.set(REFRESH_COOKIE, tokens.refreshToken);
    const headers = new Headers(request.headers);
    headers.set('cookie', request.cookies.toString());
    return withTokens(NextResponse.next({ request: { headers } }), tokens);
  }
  return NextResponse.next();
}

async function rotate(refreshToken: string, request: NextRequest) {
  try {
    const res = await fetch(`${API}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': request.headers.get('user-agent') ?? '',
        'x-forwarded-for': request.headers.get('x-forwarded-for') ?? '',
      },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return ((await res.json()) as AuthResponse).tokens;
  } catch {
    return null;
  }
}

function withTokens(res: NextResponse, tokens: AuthResponse['tokens'] | null) {
  if (!tokens) return res;
  const base = cookieBase(SECURE);
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...base, maxAge: accessCookieMaxAge(tokens.accessTokenExpiresIn) });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...base, expires: new Date(tokens.refreshTokenExpiresAt) });
  return res;
}

export const config = {
  // Run on pages only — skip static assets, images and Next internals.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)'],
};
