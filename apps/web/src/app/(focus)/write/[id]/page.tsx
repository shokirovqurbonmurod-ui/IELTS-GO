import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { AiStatus, WritingTaskDetail } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { WritingStudio } from '@/components/writing/writing-studio';

export const metadata: Metadata = { title: 'Writing studio' };

export default async function WritePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [task, status] = await Promise.all([apiFetch<WritingTaskDetail>(`/writing/tasks/${id}`), apiFetch<AiStatus>('/ai/status')]).catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  return <WritingStudio key={task.id} task={task} status={status} />;
}
