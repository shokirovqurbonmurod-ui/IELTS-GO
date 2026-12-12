'use server';

import { revalidatePath } from 'next/cache';
import { REVIEW_GRADES, type ReviewGrade, type ReviewResult } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Fail = { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

export async function reviewWordAction(wordId: string, grade: ReviewGrade): Promise<{ ok: true; data: ReviewResult } | Fail> {
  if (!UUID.test(wordId) || !REVIEW_GRADES.includes(grade)) return { ok: false, error: 'unknown' };
  try {
    return { ok: true, data: await apiFetch<ReviewResult>('/vocabulary/review', { method: 'POST', body: { wordId, grade } }) };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function saveWordAction(wordId: string): Promise<{ ok: true; saved: boolean } | Fail> {
  if (!UUID.test(wordId)) return { ok: false, error: 'unknown' };
  try {
    const r = await apiFetch<{ saved: boolean }>(`/vocabulary/${wordId}/save`, { method: 'POST' });
    revalidatePath('/vocabulary');
    return { ok: true, saved: r.saved };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
