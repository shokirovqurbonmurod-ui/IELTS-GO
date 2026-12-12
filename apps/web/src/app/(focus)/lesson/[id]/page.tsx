import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import type { LessonView } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { LessonPlayer } from '@/components/learning/lesson-player';

export const metadata: Metadata = { title: 'Lesson' };

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  let lesson: LessonView;
  try {
    lesson = await apiFetch<LessonView>(`/lessons/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    // Locked lessons send the learner back to the path, where the lock is explained.
    if (e instanceof ApiError && e.code === 'lesson.requiresPlan') redirect('/billing');
    if (e instanceof ApiError && e.status === 403) redirect('/learning');
    throw e;
  }
  return <LessonPlayer key={lesson.id} lesson={lesson} />;
}
