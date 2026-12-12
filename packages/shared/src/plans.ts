import { z } from 'zod';

/** Subscription plans (UZS per month). Single source for landing, API and payments. */
export const PLAN_KEYS = ['FREE', 'BASIC', 'PRO', 'IELTS_PRO'] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];

export const PLAN_PRICES_UZS: Record<PlanKey, number> = {
  FREE: 0,
  BASIC: 79_000,
  PRO: 149_000,
  IELTS_PRO: 249_000,
};

/** Billing periods in months with discount. */
export const BILLING_PERIODS = [
  { months: 1, discount: 0 },
  { months: 3, discount: 0.1 },
  { months: 12, discount: 0.25 },
] as const;

export const TRIAL_DAYS = 7;

/** Effective monthly price for a period, rounded to 1 000 so'm. */
export function monthlyPrice(plan: PlanKey, months: number): number {
  const period = BILLING_PERIODS.find((p) => p.months === months) ?? BILLING_PERIODS[0];
  return Math.round((PLAN_PRICES_UZS[plan] * (1 - period.discount)) / 1000) * 1000;
}

/* ------------------------------------------------------------------ */
/* Billing                                                             */
/* ------------------------------------------------------------------ */

export const PAID_PLANS = ['BASIC', 'PRO', 'IELTS_PRO'] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];
export const PAYMENT_PROVIDERS = ['payme', 'click'] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];
export const PLAN_RANK: Record<PlanKey, number> = { FREE: 0, BASIC: 1, PRO: 2, IELTS_PRO: 3 };

/** Order total in so'm for a plan, period and promo discount, rounded to 1 000 so'm. Server-side only source of truth. */
export function orderAmountUzs(plan: PaidPlan, months: number, discountPct = 0): number {
  const base = monthlyPrice(plan, months) * months;
  return Math.max(1000, Math.round((base * (1 - Math.min(90, Math.max(0, discountPct)) / 100)) / 1000) * 1000);
}

/** Adds whole months to a date (end-of-month safe: 31 Jan + 1 month → 28/29 Feb). */
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

export const createOrderSchema = z.object({
  plan: z.enum(PAID_PLANS),
  months: z.union([z.literal(1), z.literal(3), z.literal(12)]),
  provider: z.enum(PAYMENT_PROVIDERS),
  promoCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,40}$/, 'promo.invalid')
    .optional(),
});
export type CreateOrderDto = z.output<typeof createOrderSchema>;

export const promoQuoteSchema = z.object({
  plan: z.enum(PAID_PLANS),
  months: z.union([z.literal(1), z.literal(3), z.literal(12)]),
  promoCode: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/, 'promo.invalid'),
});
export type PromoQuoteDto = z.output<typeof promoQuoteSchema>;

export const createPromoSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/, 'promo.invalid'),
  percentOff: z.number().int().min(1).max(90),
  maxUses: z.number().int().min(1).max(100000).nullable().optional(),
  validUntil: z.iso.datetime().nullable().optional(),
});
export type CreatePromoDto = z.output<typeof createPromoSchema>;

export interface BillingPayment {
  id: string;
  planKey: string | null;
  months: number | null;
  amountUzs: number;
  provider: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  paidAt: string | null;
}

export interface BillingMe {
  plan: PlanKey;
  status: 'FREE' | 'TRIALING' | 'ACTIVE';
  periodEnd: string | null;
  trialAvailable: boolean;
  providers: Record<PaymentProvider, boolean>;
  payments: BillingPayment[];
}

export interface CheckoutResponse {
  orderId: string;
  amountUzs: number;
  url: string;
}

export interface PromoQuote {
  percentOff: number;
  amountUzs: number;
  fullAmountUzs: number;
}

export interface AdminPromo {
  id: string;
  code: string;
  percentOff: number;
  maxUses: number | null;
  usedCount: number;
  validUntil: string | null;
  isActive: boolean;
}

/** AI teacher messages per day by plan (a speaking feedback counts as one). Matches the pricing page. */
export const AI_DAILY_MESSAGES: Record<PlanKey, number> = { FREE: 10, BASIC: 30, PRO: 100, IELTS_PRO: 100 };
