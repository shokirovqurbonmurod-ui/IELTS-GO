'use server';

import { revalidatePath } from 'next/cache';
import type { BroadcastDto, GrantSubscriptionDto, RoleDto, Segment } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Result = { ok: true } | { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

async function run(fn: () => Promise<unknown>, path: string): Promise<Result> {
  try {
    await fn();
    revalidatePath(path);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function setUserStatusAction(id: string, status: 'ACTIVE' | 'SUSPENDED') {
  if (!UUID.test(id)) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(`/admin/users/${id}/status`, { method: 'POST', body: { status } }), '/admin/users');
}

export async function setUserRolesAction(id: string, roles: string[]) {
  if (!UUID.test(id)) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(`/admin/users/${id}/roles`, { method: 'PUT', body: { roles } }), '/admin/users');
}

export async function saveRoleAction(id: string | null, dto: RoleDto) {
  if (id && !UUID.test(id)) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(id ? `/admin/roles/${id}` : '/admin/roles', { method: id ? 'PUT' : 'POST', body: dto }), '/admin/roles');
}

export async function deleteRoleAction(id: string) {
  if (!UUID.test(id)) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(`/admin/roles/${id}`, { method: 'DELETE' }), '/admin/roles');
}

export async function revokeSessionAction(familyId: string) {
  if (!UUID.test(familyId)) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(`/admin/sessions/${familyId}/revoke`, { method: 'POST' }), '/admin/sessions');
}

export async function setContentStatusAction(kind: 'lesson' | 'unit', id: string, status: 'DRAFT' | 'PUBLISHED') {
  if (!UUID.test(id) || (kind !== 'lesson' && kind !== 'unit')) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(`/admin/content/${kind}s/${id}/status`, { method: 'POST', body: { status } }), '/admin/content');
}

export async function grantSubscriptionAction(dto: GrantSubscriptionDto): Promise<({ ok: true } & { periodEnd: string }) | { ok: false; error: string }> {
  try {
    const r = await apiFetch<{ periodEnd: string }>('/admin/subscriptions', { method: 'POST', body: dto });
    revalidatePath('/admin/subscriptions');
    return { ok: true, periodEnd: r.periodEnd };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function cancelSubscriptionAction(id: string) {
  if (!UUID.test(id)) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(`/admin/subscriptions/${id}/cancel`, { method: 'POST' }), '/admin/subscriptions');
}

export async function previewSegmentAction(segment: Segment): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  try {
    const r = await apiFetch<{ count: number }>('/admin/notifications/preview', { method: 'POST', body: { segment } });
    return { ok: true, count: r.count };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function broadcastAction(dto: BroadcastDto): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  try {
    const r = await apiFetch<{ count: number }>('/admin/notifications', { method: 'POST', body: dto });
    revalidatePath('/admin/marketing');
    return { ok: true, count: r.count };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function resolveChatReportAction(id: string, action: 'hide' | 'dismiss') {
  if (!UUID.test(id) || (action !== 'hide' && action !== 'dismiss')) return { ok: false, error: 'unknown' } satisfies Result;
  return run(() => apiFetch(`/admin/chat-reports/${id}`, { method: 'POST', body: { action } }), '/admin/chat-reports');
}
