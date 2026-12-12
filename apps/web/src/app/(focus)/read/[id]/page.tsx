import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { BookReaderView } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { BookReader } from '@/components/books/book-reader';

export const metadata: Metadata = { title: 'Reader', robots: { index: false, follow: false } };

export default async function ReadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  let book: BookReaderView;
  try {
    book = await apiFetch<BookReaderView>(`/books/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  return <BookReader book={book} />;
}
