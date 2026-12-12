import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ExamSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { ExamRunner } from '@/components/community/exam-runner';

export const metadata: Metadata = { title: 'Test' };

export default async function ExamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exams = await apiFetch<ExamSummary[]>('/exams');
  const exam = exams.find((e) => e.slug === slug);
  if (!exam) notFound();
  return <ExamRunner exam={exam} />;
}
