'use server';

import { revalidatePath } from 'next/cache';
import {
  REVIEW_GRADES, notebookEntrySchema, notebookPatchSchema,
  type NotebookEntryDto, type NotebookItem, type NotebookLookup, type NotebookPatchDto, type NotebookReviewResult, type ReviewGrade,
} from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Res<T> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const fail = (e: unknown) => ({ ok: false as const, error: e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown' });
const firstIssue = (issues: { message: string }[]) => issues[0]?.message ?? 'unknown';

export async function lookupAction(term: string): Promise<NotebookLookup | null> {
  const t = term.trim().slice(0, 120);
  if (!t) return null;
  try {
    const r = await apiFetch<NotebookLookup | Record<string, never>>(`/notebook/lookup?term=${encodeURIComponent(t)}`);
    return 'wordId' in r ? (r as NotebookLookup) : null;
  } catch {
    return null;
  }
}

export async function createEntryAction(dto: NotebookEntryDto): Promise<Res<NotebookItem>> {
  const parsed = notebookEntrySchema.safeParse(dto);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error.issues) };
  try {
    const data = await apiFetch<NotebookItem>('/notebook', { method: 'POST', body: parsed.data });
    revalidatePath('/notebook');
    return { ok: true, data };
  } catch (e) {
    return fail(e);
  }
}

export async function updateEntryAction(id: string, dto: NotebookPatchDto): Promise<Res<NotebookItem>> {
  if (!UUID.test(id)) return { ok: false, error: 'notebook.notFound' };
  const parsed = notebookPatchSchema.safeParse(dto);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error.issues) };
  try {
    const data = await apiFetch<NotebookItem>(`/notebook/${id}`, { method: 'PATCH', body: parsed.data });
    revalidatePath('/notebook');
    return { ok: true, data };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteEntryAction(id: string): Promise<Res<null>> {
  if (!UUID.test(id)) return { ok: false, error: 'notebook.notFound' };
  try {
    await apiFetch(`/notebook/${id}`, { method: 'DELETE' });
    revalidatePath('/notebook');
    return { ok: true, data: null };
  } catch (e) {
    return fail(e);
  }
}

export async function addDictionaryWordAction(wordId: string): Promise<Res<NotebookItem>> {
  if (!UUID.test(wordId)) return { ok: false, error: 'vocab.word' };
  try {
    const data = await apiFetch<NotebookItem>(`/notebook/words/${wordId}`, { method: 'POST' });
    revalidatePath('/notebook');
    return { ok: true, data };
  } catch (e) {
    return fail(e);
  }
}

export async function reviewEntryAction(id: string, grade: ReviewGrade): Promise<Res<NotebookReviewResult>> {
  if (!UUID.test(id) || !REVIEW_GRADES.includes(grade)) return { ok: false, error: 'unknown' };
  try {
    return { ok: true, data: await apiFetch<NotebookReviewResult>(`/notebook/${id}/review`, { method: 'POST', body: { grade } }) };
  } catch (e) {
    return fail(e);
  }
}
