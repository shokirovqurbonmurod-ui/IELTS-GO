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
