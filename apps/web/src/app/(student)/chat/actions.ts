'use server';

import {
  chatEditSchema, chatReportSchema, chatSendSchema,
  type ChatContact, type ChatDetail, type ChatMessageView, type ChatPage, type ChatSummary,
} from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Res<T> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const fail = (e: unknown) => ({ ok: false as const, error: e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown' });
const bad = { ok: false as const, error: 'chat.notFound' };
async function run<T>(fn: () => Promise<T>): Promise<Res<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return fail(e);
  }
}

export async function chatListAction() {
  return run(() => apiFetch<ChatSummary[]>('/chat'));
}

/** Newest page of a chat: used for polling, so edits and deletions show up too. */
export async function chatLatestAction(id: string) {
  if (!UUID.test(id)) return bad;
  return run(() => apiFetch<ChatPage>(`/chat/${id}/messages`));
}

export async function chatOlderAction(id: string, before: string) {
  if (!UUID.test(id) || !UUID.test(before)) return bad;
  return run(() => apiFetch<ChatPage>(`/chat/${id}/messages?before=${before}`));
}

export async function chatSendAction(id: string, body: string, replyToId: string | null): Promise<Res<ChatMessageView>> {
  if (!UUID.test(id)) return bad;
  const parsed = chatSendSchema.safeParse({ body, replyToId });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  return run(() => apiFetch<ChatMessageView>(`/chat/${id}/messages`, { method: 'POST', body: parsed.data }));
}

export async function chatEditAction(messageId: string, body: string): Promise<Res<ChatMessageView>> {
  if (!UUID.test(messageId)) return bad;
  const parsed = chatEditSchema.safeParse({ body });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  return run(() => apiFetch<ChatMessageView>(`/chat/messages/${messageId}`, { method: 'PATCH', body: parsed.data }));
}

export async function chatDeleteAction(messageId: string) {
  if (!UUID.test(messageId)) return bad;
  return run(() => apiFetch<{ ok: boolean }>(`/chat/messages/${messageId}`, { method: 'DELETE' }));
}

export async function chatReportAction(messageId: string, reason: string) {
  if (!UUID.test(messageId)) return bad;
  const parsed = chatReportSchema.safeParse({ reason });
  if (!parsed.success) return { ok: false as const, error: 'unknown' };
  return run(() => apiFetch<{ ok: boolean }>(`/chat/messages/${messageId}/report`, { method: 'POST', body: parsed.data }));
}

export async function chatReadAction(id: string) {
  if (!UUID.test(id)) return bad;
  return run(() => apiFetch<{ ok: boolean }>(`/chat/${id}/read`, { method: 'POST' }));
}

export async function chatSettingsAction(id: string, patch: { locked?: boolean; blocked?: boolean }) {
  if (!UUID.test(id)) return bad;
  return run(() => apiFetch<ChatDetail>(`/chat/${id}`, { method: 'PATCH', body: patch }));
}

export async function chatContactsAction(q: string) {
  return run(() => apiFetch<ChatContact[]>(`/chat/contacts?q=${encodeURIComponent(q.trim().slice(0, 60))}`));
}

export async function chatOpenDirectAction(userId: string) {
  if (!UUID.test(userId)) return bad;
  return run(() => apiFetch<{ id: string }>('/chat/direct', { method: 'POST', body: { userId } }));
}
