import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { AiStatus, SpeakingAttemptView, SpeakingTaskView } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { SpeakingStudio } from '@/components/ai/speaking-studio';

export const metadata: Metadata = { title: 'Speaking studio' };

export default async function SpeakPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [task, status, history] = await Promise.all([
    apiFetch<SpeakingTaskView>(`/speaking/tasks/${id}`),
    apiFetch<AiStatus>('/ai/status'),
    apiFetch<SpeakingAttemptView[]>(`/speaking/attempts?task=${id}`),
  ]).catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  return <SpeakingStudio key={task.id} task={task} status={status} history={history} />;
}
