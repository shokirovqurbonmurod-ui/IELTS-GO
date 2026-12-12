'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

type Fail = { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

export async function joinClassAction(code: string): Promise<{ ok: true; name: string } | Fail> {
  try {
    const r = await apiFetch<{ name: string }>('/classes/join', { method: 'POST', body: { code } });
    revalidatePath('/groups');
    return { ok: true, name: r.name };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function leaveClassAction(id: string): Promise<{ ok: true } | Fail> {
  if (!UUID.test(id)) return { ok: false, error: 'unknown' };
  try {
    await apiFetch(`/classes/${id}/membership`, { method: 'DELETE' });
    revalidatePath('/groups');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function submitAnswerAction(id: string, answer: string): Promise<{ ok: true } | Fail> {
  if (!UUID.test(id)) return { ok: false, error: 'unknown' };
  try {
    await apiFetch(`/classes/assignments/${id}/submit`, { method: 'POST', body: { answer } });
    revalidatePath('/groups');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
