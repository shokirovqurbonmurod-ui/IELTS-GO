import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isBookShelf, type CourseBookView } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { CourseBook } from '@/components/books/course-book';

export const metadata: Metadata = { title: 'IELTS GO book', robots: { index: false, follow: false } };

export default async function CourseBookPage({ params }: { params: Promise<{ course: string; shelf: string }> }) {
  const { course, shelf } = await params;
  if (!isBookShelf(shelf) || !/^[a-z0-9-]{1,120}$/.test(course)) notFound();
  let book: CourseBookView;
  try {
    book = await apiFetch<CourseBookView>(`/course-books/${course}/${shelf}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  return <CourseBook book={book} />;
}
