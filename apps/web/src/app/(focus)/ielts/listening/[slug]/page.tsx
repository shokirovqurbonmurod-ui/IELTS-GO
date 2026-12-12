import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { MockTestSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { ListeningExam } from '@/components/ielts/listening-exam';

export const metadata: Metadata = { title: 'IELTS Listening' };

export default async function ListeningExamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tests = await apiFetch<MockTestSummary[]>('/ielts/listening');
  const test = tests.find((m) => m.slug === slug);
  if (!test) notFound();
  return <ListeningExam test={test} />;
}
