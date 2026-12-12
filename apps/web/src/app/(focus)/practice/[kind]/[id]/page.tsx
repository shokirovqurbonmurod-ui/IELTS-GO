import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PRACTICE_KINDS, type PracticeKind, type PracticeView } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { PracticeRunner } from '@/components/practice/practice-runner';

export const metadata: Metadata = { title: 'Practice' };

export default async function PracticePage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!(PRACTICE_KINDS as readonly string[]).includes(kind) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const view = await apiFetch<PracticeView>(`/practice/${kind}/${id}`).catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  return <PracticeRunner key={view.id} view={view} kind={kind as PracticeKind} />;
}
