'use server';

import { revalidatePath } from 'next/cache';
import { writingDraftSchema, writingSubmitSchema, type WritingSubmissionView, type WritingSubmitDto } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

export async function saveDraftAction(taskId: string, text: string): Promise<{ ok: true; savedAt: string } | { ok: false; error: string }> {
  const parsed = writingDraftSchema.safeParse({ text });
  if (!UUID.test(taskId)) return { ok: false, error: 'writing.notFound' };
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  try {
    const r = await apiFetch<{ savedAt: string }>(`/writing/tasks/${taskId}/draft`, { method: 'PUT', body: parsed.data });
    return { ok: true, savedAt: r.savedAt };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function submitWritingAction(taskId: string, input: WritingSubmitDto): Promise<{ ok: true; data: WritingSubmissionView } | { ok: false; error: string }> {
  const parsed = writingSubmitSchema.safeParse(input);
  if (!UUID.test(taskId)) return { ok: false, error: 'writing.notFound' };
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  try {
    const data = await apiFetch<WritingSubmissionView>(`/writing/tasks/${taskId}/submissions`, { method: 'POST', body: parsed.data });
    revalidatePath('/writing');
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
