'use server';

import { revalidatePath } from 'next/cache';
import { feedbackReviewSchema, type FeedbackReviewDto, type ReviewDetail } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

const UUID = /^[0-9a-f-]{36}$/i;

export async function reviewAction(id: string, input: FeedbackReviewDto): Promise<{ ok: true; data: ReviewDetail } | { ok: false; error: string }> {
  if (!UUID.test(id)) return { ok: false, error: 'review.notFound' };
  const parsed = feedbackReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  try {
    const data = await apiFetch<ReviewDetail>(`/mentor/reviews/${id}`, { method: 'POST', body: parsed.data });
    revalidatePath('/mentor/reviews');
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown' };
  }
}
