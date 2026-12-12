'use server';

import { revalidatePath } from 'next/cache';
import { examSubmitSchema, type ExamResult, type ExamSession, type ExamSubmitDto } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');
const SLUG = /^[a-z0-9-]{1,120}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export async function startExamAction(slug: string): Promise<Result<ExamSession>> {
  if (!SLUG.test(slug)) return { ok: false, error: 'exam.notFound' };
  try {
    return { ok: true, data: await apiFetch<ExamSession>(`/exams/${slug}/start`, { method: 'POST' }) };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function submitExamAction(attemptId: string, input: ExamSubmitDto): Promise<Result<ExamResult>> {
  const parsed = examSubmitSchema.safeParse(input);
  if (!UUID.test(attemptId) || !parsed.success) return { ok: false, error: 'unknown' };
  try {
    const data = await apiFetch<ExamResult>(`/exams/attempts/${attemptId}/submit`, { method: 'POST', body: parsed.data });
    revalidatePath('/exams');
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
