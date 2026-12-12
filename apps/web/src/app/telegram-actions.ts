'use server';

import { telegramAnnounceSchema, type ClassTelegramStatus, type TelegramAdminStatus, type TelegramLinkCode, type TelegramMe } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Res<T> = { ok: true; data: T } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
async function run<T>(fn: () => Promise<T>): Promise<Res<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, error: e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown' };
  }
}
const bad = { ok: false as const, error: 'class.notFound' };

export async function telegramMeAction() {
  return run(() => apiFetch<TelegramMe>('/telegram/me'));
}
export async function telegramLinkAction() {
  return run(() => apiFetch<TelegramLinkCode>('/telegram/link', { method: 'POST' }));
}
export async function telegramNotifyAction(notify: boolean) {
  return run(() => apiFetch<TelegramMe>('/telegram/me', { method: 'PATCH', body: { notify: !!notify } }));
}
export async function telegramUnlinkAction() {
  return run(() => apiFetch<TelegramMe>('/telegram/me', { method: 'DELETE' }));
}

export async function classTelegramAction(classId: string) {
  if (!UUID.test(classId)) return bad;
  return run(() => apiFetch<ClassTelegramStatus>(`/mentor/classes/${classId}/telegram`));
}
export async function classTelegramCodeAction(classId: string) {
  if (!UUID.test(classId)) return bad;
  return run(() => apiFetch<TelegramLinkCode>(`/mentor/classes/${classId}/telegram/code`, { method: 'POST' }));
}
export async function classTelegramUnlinkAction(classId: string) {
  if (!UUID.test(classId)) return bad;
  return run(() => apiFetch<ClassTelegramStatus>(`/mentor/classes/${classId}/telegram`, { method: 'DELETE' }));
}
export async function classTelegramAnnounceAction(classId: string, text: string) {
  if (!UUID.test(classId)) return bad;
  const parsed = telegramAnnounceSchema.safeParse({ text });
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'unknown' };
  return run(() => apiFetch<{ ok: boolean }>(`/mentor/classes/${classId}/telegram/announce`, { method: 'POST', body: parsed.data }));
}

export async function telegramWebhookAction() {
  return run(() => apiFetch<TelegramAdminStatus>('/admin/telegram/webhook', { method: 'POST' }));
}
