'use server';

import { revalidatePath } from 'next/cache';
import { speakingSubmitSchema, type SpeakingAttemptView, type SpeakingSubmitDto } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

export async function submitSpeakingAction(taskId: string, input: SpeakingSubmitDto): Promise<{ ok: true; data: SpeakingAttemptView } | { ok: false; error: string }> {
  const parsed = speakingSubmitSchema.safeParse(input);
  if (!UUID.test(taskId)) return { ok: false, error: 'speaking.notFound' };
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  try {
    const data = await apiFetch<SpeakingAttemptView>(`/speaking/tasks/${taskId}/attempts`, { method: 'POST', body: parsed.data });
    revalidatePath('/speaking');
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
