import 'server-only';

/** Server-only configuration. Nothing here is exposed to the browser bundle. */
export const config = {
  apiUrl: (process.env.API_INTERNAL_URL ?? 'http://localhost:4000').replace(/\/$/, ''),
  cookieSecure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
};
