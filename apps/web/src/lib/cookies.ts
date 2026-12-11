/** Cookie names and options shared by proxy.ts (edge of the app) and server code. */
export const ACCESS_COOKIE = 'ea_at';
export const REFRESH_COOKIE = 'ea_rt';
export const THEME_COOKIE = 'ea_theme';

export function cookieBase(secure: boolean) {
  return { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' };
}

/** Access cookie lives slightly shorter than the JWT so we refresh before it expires. */
export function accessCookieMaxAge(expiresInSec: number) {
  return Math.max(30, expiresInSec - 30);
}
