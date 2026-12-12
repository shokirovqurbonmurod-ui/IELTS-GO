import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PERMISSIONS, type ClassDetail } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { ClassWorkspace } from '@/components/classes/class-workspace';
import { scheduleText } from '@/components/classes/schedule';

export const metadata: Metadata = { title: 'Group' };

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePermission(PERMISSIONS.CLASS_MANAGE);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const canAssign = me.permissions.includes(PERMISSIONS.ASSIGNMENT_MANAGE);
  const [{ t }, c, lessons] = await Promise.all([
    getDictionary(),
    apiFetch<ClassDetail>(`/mentor/classes/${id}`).catch((e: unknown) => {
      if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
      throw e;
    }),
    canAssign ? apiFetch<{ id: string; title: string; level: string; unit: number }[]>('/mentor/lessons') : Promise.resolve([]),
  ]);
  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">{c.level ?? ''}</p>
      <h1 className="font-display text-2xl font-bold tracking-tight">{c.name}</h1>
      <p className="mt-1 text-sm text-ink-soft">{scheduleText(t, c.scheduleDays, c.scheduleTime, c.durationMin)}</p>
      <ClassWorkspace c={c} lessons={lessons} canAssign={canAssign} />
    </div>
  );
}
