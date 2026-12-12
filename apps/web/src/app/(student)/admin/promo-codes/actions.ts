'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

type Result = { ok: true } | { ok: false; error: string };
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

export async function createPromoAction(input: { code: string; percentOff: number; maxUses: number | null; validUntil: string | null }): Promise<Result> {
  try {
    await apiFetch('/admin/promo-codes', { method: 'POST', body: input });
    revalidatePath('/admin/promo-codes');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function togglePromoAction(id: string): Promise<Result> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'unknown' };
  try {
    await apiFetch(`/admin/promo-codes/${id}/toggle`, { method: 'POST' });
    revalidatePath('/admin/promo-codes');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
