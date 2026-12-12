import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, Library } from 'lucide-react';
import { isBookShelf, type BookSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';
import { Badge, EmptyState } from '@/components/ui/misc';

export const metadata: Metadata = { title: 'Books' };

export default async function ShelfPage({ params }: { params: Promise<{ shelf: string }> }) {
  const { shelf } = await params;
  if (!isBookShelf(shelf)) notFound();
  const [{ t }, books] = await Promise.all([getDictionary(), apiFetch<BookSummary[]>(`/books?shelf=${shelf}`)]);
  const b = t.books;
  const s = b.shelves[shelf];

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{s.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{s.text}</p>

      {!books.length ? (
        <div className="mt-8">
          <EmptyState icon={<Library className="size-7" />} title={b.empty} text={b.emptyHint} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="book-list">
          {books.map((book) => (
            <li key={book.id}>
              <Link href={`/read/${book.id}`} className="group block h-full">
                <Card className="flex h-full flex-col p-4 transition-shadow group-hover:shadow-lg sm:p-4">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-surface-muted">
                    {/* Cover = page 1, served through the authenticated reader route. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/books/${book.id}/pages/1`}
                      alt=""
                      draggable={false}
                      loading="lazy"
                      className="pointer-events-none size-full select-none object-cover object-top"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {book.level && <Badge tone="brand">{book.level}</Badge>}
                    <Badge>{book.licenseStatus === 'ORIGINAL' ? b.original : b.licensed}</Badge>
                  </div>
                  <h2 className="mt-2 font-display text-base font-semibold text-ink">{book.title}</h2>
                  {book.publisher && <p className="text-xs text-ink-faint">{book.publisher}</p>}
                  {book.description && <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{book.description}</p>}
                  <div className="mt-auto flex items-center justify-between pt-3 text-xs text-ink-faint">
                    <span>{fmt(b.pages, { n: book.pageCount })}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-brand">
                      <BookOpen className="size-3.5" aria-hidden /> {b.read}
                    </span>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
