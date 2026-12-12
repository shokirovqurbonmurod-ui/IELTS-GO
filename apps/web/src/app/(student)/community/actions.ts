'use server';

import { revalidatePath } from 'next/cache';
import { clubSchema, type ClubDto, type ClubView } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Fail = { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

async function run(fn: () => Promise<unknown>): Promise<{ ok: true } | Fail> {
  try {
    await fn();
    revalidatePath('/community');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function joinClubAction(id: string) {
  if (!UUID.test(id)) return { ok: false, error: 'club.notFound' } as Fail;
  return run(() => apiFetch(`/clubs/${id}/join`, { method: 'POST' }));
}

export async function leaveClubAction(id: string) {
  if (!UUID.test(id)) return { ok: false, error: 'club.notFound' } as Fail;
  return run(() => apiFetch(`/clubs/${id}/join`, { method: 'DELETE' }));
}

export async function cancelClubAction(id: string) {
  if (!UUID.test(id)) return { ok: false, error: 'club.notFound' } as Fail;
  return run(() => apiFetch(`/clubs/${id}`, { method: 'DELETE' }));
}

export async function saveClubAction(id: string | null, input: ClubDto) {
  const parsed = clubSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' } as Fail;
  if (id && !UUID.test(id)) return { ok: false, error: 'club.notFound' } as Fail;
  return run(() => apiFetch<ClubView>(id ? `/clubs/${id}` : '/clubs', { method: id ? 'PUT' : 'POST', body: parsed.data }));
}
