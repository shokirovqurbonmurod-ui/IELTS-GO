'use server';

import { revalidatePath } from 'next/cache';
import { exerciseAttemptSchema, PRACTICE_KINDS, type PracticeKind, type PracticeResult } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

export async function checkPracticeAction(kind: PracticeKind, id: string, answers: { questionId: string; value: string | null }[], durationSec: number): Promise<{ ok: true; data: PracticeResult } | { ok: false; error: string }> {
  if (!PRACTICE_KINDS.includes(kind) || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: 'practice.notFound' };
  const parsed = exerciseAttemptSchema.safeParse({ answers, durationSec: Math.min(7200, Math.max(0, Math.round(durationSec))) });
  if (!parsed.success) return { ok: false, error: 'unknown' };
  try {
    const data = await apiFetch<PracticeResult>(`/practice/${kind}/${id}/check`, { method: 'POST', body: parsed.data });
    revalidatePath(`/${kind}`);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown' };
  }
}
