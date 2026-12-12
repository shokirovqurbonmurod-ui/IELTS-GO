'use server';

import { revalidatePath } from 'next/cache';
import type { CheckoutResponse, PromoQuote } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Fail = { ok: false; error: string };
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

type Months = 1 | 3 | 12;
type Plan = 'BASIC' | 'PRO' | 'IELTS_PRO';

export async function startTrialAction(): Promise<{ ok: true } | Fail> {
  try {
    await apiFetch('/billing/trial', { method: 'POST' });
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function quotePromoAction(plan: Plan, months: Months, promoCode: string): Promise<({ ok: true } & PromoQuote) | Fail> {
  try {
    const q = await apiFetch<PromoQuote>('/billing/promo/quote', { method: 'POST', body: { plan, months, promoCode } });
    return { ok: true, ...q };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function createOrderAction(input: { plan: Plan; months: Months; provider: 'payme' | 'click'; promoCode?: string }): Promise<({ ok: true } & CheckoutResponse) | Fail> {
  try {
    const r = await apiFetch<CheckoutResponse>('/billing/orders', { method: 'POST', body: input });
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
