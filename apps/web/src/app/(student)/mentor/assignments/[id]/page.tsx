import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PERMISSIONS, type AssignmentDetail } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { tashkentDateTime } from '@/lib/format';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Badge } from '@/components/ui/misc';
import { Submissions } from '@/components/classes/submissions';

export const metadata: Metadata = { title: 'Homework' };

export default async function AssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePermission(PERMISSIONS.ASSIGNMENT_MANAGE);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ t }, a] = await Promise.all([
    getDictionary(),
    apiFetch<AssignmentDetail>(`/mentor/assignments/${id}`).catch((e: unknown) => {
      if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
      throw e;
    }),
  ]);
  const m = t.classes.mentor;
  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/mentor/${a.classId}`} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t.classes.assignment.back}
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">{a.title}</h1>
      {a.description && <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{a.description}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Badge>{a.type === 'lesson' ? m.typeLesson : m.typeText}</Badge>
        {a.lesson && <Badge tone="brand">{a.lesson.title}</Badge>}
        {a.dueAt && <Badge tone="warning">{fmt(t.classes.groups.due, { date: tashkentDateTime(a.dueAt) })}</Badge>}
        <Badge tone="success">{fmt(m.progress, { done: a.done, total: a.total })}</Badge>
      </div>
      <Submissions a={a} canGrade={me.permissions.includes(PERMISSIONS.FEEDBACK_REVIEW)} />
    </div>
  );
}
