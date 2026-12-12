'use server';

import { revalidatePath } from 'next/cache';
import { createBookSchema, type CreateBookDto } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');
const UUID = /^[0-9a-f-]{36}$/i;

export async function createBookAction(input: CreateBookDto): Promise<Result<{ id: string }>> {
  const parsed = createBookSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  try {
    const data = await apiFetch<{ id: string }>('/admin/books', { method: 'POST', body: parsed.data });
    revalidatePath('/admin/books');
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function bookStatusAction(id: string, action: 'publish' | 'unpublish' | 'delete'): Promise<Result<null>> {
  if (!UUID.test(id)) return { ok: false, error: 'book.notFound' };
  try {
    if (action === 'delete') await apiFetch(`/admin/books/${id}`, { method: 'DELETE' });
    else await apiFetch(`/admin/books/${id}/${action}`, { method: 'POST' });
    revalidatePath('/', 'layout');
    return { ok: true, data: null };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
