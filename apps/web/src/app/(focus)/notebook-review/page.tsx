import type { Metadata } from 'next';
import type { NotebookItem } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { NotebookReview } from '@/components/notebook/notebook-review';

export const metadata: Metadata = { title: 'Notebook review' };

export default async function NotebookReviewPage() {
  const cards = await apiFetch<NotebookItem[]>('/notebook/review');
  return <NotebookReview initial={cards} />;
}
