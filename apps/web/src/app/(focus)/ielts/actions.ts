'use server';

import { revalidatePath } from 'next/cache';
import { mockSubmitSchema, type MockResult, type MockSession } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Res<T> = { ok: true; data: T } | { ok: false; error: string };
const fail = (e: unknown) => ({ ok: false as const, error: e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown' });
const UUID = /^[0-9a-f-]{36}$/i;

export async function startMockAction(slug: string): Promise<Res<MockSession>> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return { ok: false, error: 'ielts.notFound' };
  try {
    return { ok: true, data: await apiFetch<MockSession>(`/ielts/listening/${slug}/start`, { method: 'POST' }) };
  } catch (e) {
    return fail(e);
  }
}

export async function submitMockAction(attemptId: string, answers: { questionId: string; value: string | null }[]): Promise<Res<MockResult>> {
  if (!UUID.test(attemptId)) return { ok: false, error: 'ielts.attempt' };
  const parsed = mockSubmitSchema.safeParse({ answers });
  if (!parsed.success) return { ok: false, error: 'unknown' };
  try {
    const data = await apiFetch<MockResult>(`/ielts/attempts/${attemptId}/submit`, { method: 'POST', body: parsed.data });
    revalidatePath('/ielts');
    return { ok: true, data };
  } catch (e) {
    return fail(e);
  }
}

export async function abandonMockAction(attemptId: string): Promise<Res<null>> {
  if (!UUID.test(attemptId)) return { ok: false, error: 'ielts.attempt' };
  try {
    await apiFetch(`/ielts/attempts/${attemptId}/abandon`, { method: 'POST' });
    revalidatePath('/ielts');
    return { ok: true, data: null };
  } catch (e) {
    return fail(e);
  }
}
