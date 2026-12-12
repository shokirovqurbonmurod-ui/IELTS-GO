import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PERMISSIONS, type AdminBook } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requireUser } from '@/lib/session';
import { getDictionary } from '@/i18n';
import { BookAdmin } from '@/components/books/book-admin';

export const metadata: Metadata = { title: 'Manage books' };

export default async function AdminBooksPage() {
  const user = await requireUser();
  if (!user.permissions.includes(PERMISSIONS.BOOK_LICENSE_MANAGE)) notFound();
  const [{ t }, books] = await Promise.all([getDictionary(), apiFetch<AdminBook[]>('/admin/books')]);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.books.admin.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.books.admin.subtitle}</p>
      <BookAdmin books={books} />
    </div>
  );
}
