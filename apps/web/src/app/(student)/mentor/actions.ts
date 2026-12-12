'use server';

import { revalidatePath } from 'next/cache';
import type { AssignmentDto, AttendanceDto, ClassDto, GradeDto } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Fail = { ok: false; error: string };
type Result<T = object> = ({ ok: true } & T) | Fail;
const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');
const bad = { ok: false, error: 'unknown' } as const;

async function run<T extends object>(fn: () => Promise<T>, paths: string[]): Promise<Result<T>> {
  try {
    const r = await fn();
    paths.forEach((p) => revalidatePath(p));
    return { ok: true, ...(r ?? ({} as T)) };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function saveClassAction(id: string | null, dto: ClassDto) {
  if (id && !UUID.test(id)) return bad;
  return run(() => apiFetch<{ id: string }>(id ? `/mentor/classes/${id}` : '/mentor/classes', { method: id ? 'PUT' : 'POST', body: dto }), ['/mentor', id ? `/mentor/${id}` : '/mentor']);
}

export async function archiveClassAction(id: string, archived: boolean) {
  if (!UUID.test(id)) return bad;
  return run(() => apiFetch<{ archived: boolean }>(`/mentor/classes/${id}/archive`, { method: 'POST', body: { archived } }), ['/mentor', `/mentor/${id}`]);
}

export async function newCodeAction(id: string) {
  if (!UUID.test(id)) return bad;
  return run(() => apiFetch<{ joinCode: string }>(`/mentor/classes/${id}/code`, { method: 'POST' }), [`/mentor/${id}`]);
}

export async function removeMemberAction(id: string, userId: string) {
  if (!UUID.test(id) || !UUID.test(userId)) return bad;
  return run(() => apiFetch<object>(`/mentor/classes/${id}/members/${userId}`, { method: 'DELETE' }), [`/mentor/${id}`]);
}

export async function attendanceSheetAction(id: string, date: string) {
  if (!UUID.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return bad;
  return run(() => apiFetch<{ date: string; marks: { userId: string; fullName: string; present: boolean | null; note: string | null }[] }>(`/mentor/classes/${id}/attendance?date=${date}`), []);
}

export async function saveAttendanceAction(id: string, dto: AttendanceDto) {
  if (!UUID.test(id)) return bad;
  return run(() => apiFetch<{ saved: number }>(`/mentor/classes/${id}/attendance`, { method: 'PUT', body: dto }), [`/mentor/${id}`]);
}

export async function createAssignmentAction(id: string, dto: AssignmentDto) {
  if (!UUID.test(id)) return bad;
  return run(() => apiFetch<{ id: string }>(`/mentor/classes/${id}/assignments`, { method: 'POST', body: dto }), [`/mentor/${id}`]);
}

export async function deleteAssignmentAction(id: string, classId: string) {
  if (!UUID.test(id) || !UUID.test(classId)) return bad;
  return run(() => apiFetch<object>(`/mentor/assignments/${id}`, { method: 'DELETE' }), [`/mentor/${classId}`]);
}

export async function gradeAction(id: string, userId: string, dto: GradeDto) {
  if (!UUID.test(id) || !UUID.test(userId)) return bad;
  return run(() => apiFetch<{ score: number }>(`/mentor/assignments/${id}/grade/${userId}`, { method: 'POST', body: dto }), [`/mentor/assignments/${id}`]);
}
