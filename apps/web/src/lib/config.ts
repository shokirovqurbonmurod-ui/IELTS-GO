import 'server-only';

/** Public URL of the production API on Railway (not a secret). */
const PRODUCTION_API_URL = 'https://eaapi-production.up.railway.app';

/** Server-only configuration. Nothing here is exposed to the browser bundle. */
export const config = {
  // API_INTERNAL_URL overrides; on Vercel (VERCEL=1) we default to the Railway API.
  apiUrl: (process.env.API_INTERNAL_URL ?? (process.env.VERCEL ? PRODUCTION_API_URL : 'http://localhost:4000')).replace(/\/$/, ''),
  cookieSecure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
};
