import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { z } from 'zod';

// Load the repo-root .env (single source of truth for local development).
loadEnv({ path: path.resolve(__dirname, '../../../../.env'), quiet: true });
loadEnv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  // Hosting platforms (Railway, Render…) inject PORT; API_PORT wins when both are set.
  API_PORT: z.preprocess((v) => (v === '' || v === undefined ? undefined : v), z.coerce.number().int().positive().optional())
    .transform((v) => v ?? (Number(process.env.PORT) || 4000)),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  // Public web URL (payment return pages).
  WEB_URL: z.string().url().default('https://ielts-go-five.vercel.app'),
  // Payme (Paycom) merchant — payments are disabled until both are set.
  PAYME_MERCHANT_ID: z.string().optional(),
  PAYME_KEY: z.string().optional(),
  PAYME_CHECKOUT_URL: z.string().url().default('https://checkout.paycom.uz'),
  // Click merchant — disabled until all are set.
  CLICK_SERVICE_ID: z.string().optional(),
  CLICK_MERCHANT_ID: z.string().optional(),
  CLICK_SECRET_KEY: z.string().optional(),
  // AI teacher and speaking feedback (Claude). Off until the key is set; never sent to the browser.
  ANTHROPIC_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('claude-opus-5-5'),
  // Telegram bot (notifications, class groups). Off until the token is set; never sent to the browser.
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_BOT_USERNAME: z.string().optional(),
  /** Secret Telegram echoes in X-Telegram-Bot-Api-Secret-Token; derived from the token when unset. */
  TELEGRAM_WEBHOOK_SECRET: z.string().optional(),
  TELEGRAM_API_BASE: z.string().url().default('https://api.telegram.org'),
  /** Public API base used for the webhook URL. */
  API_PUBLIC_URL: z.string().url().default('https://eaapi-production.up.railway.app'),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Validated environment. Fails fast at boot with a readable message instead of at first use. */
export function env(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment variables:\n${issues}\nCopy .env.example to .env at the repo root.`);
  }
  cached = parsed.data;
  return cached;
}
