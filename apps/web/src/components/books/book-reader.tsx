'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, ShieldCheck, ZoomIn, ZoomOut } from 'lucide-react';
import { BOOK_SHELVES, type BookReaderView, type BookShelf } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';

const ZOOMS = [60, 75, 90, 100, 125, 150, 200];
const shelfOf = (category: string) => (Object.entries(BOOK_SHELVES).find(([, c]) => c === category)?.[0] ?? 'student-books') as BookShelf;
const storageKey = (id: string) => `ea_book_page_${id}`;

/**
 * View-only reader: pages are images streamed through the authenticated BFF (no file URL, no download
 * button, no caching), every page carries a watermark with the reader's email, and the context menu,
 * dragging and printing are disabled. Screenshots cannot be prevented by any website; the watermark
 * makes leaked copies traceable.
 */
export function BookReader({ book }: { book: BookReaderView }) {
  const { t } = useI18n();
  const r = t.books.reader;
  const total = book.pageCount;
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(3);
  const [loading, setLoading] = useState(true);

  // Resume where the reader stopped last time (client-only, after hydration).
  useEffect(() => {
    const saved = Number(localStorage.getItem(storageKey(book.id)));
    if (saved >= 1 && saved <= total) setPage(saved); // eslint-disable-line react-hooks/set-state-in-effect
  }, [book.id, total]);

  const go = useCallback(
    (n: number) => {
      const next = Math.min(total, Math.max(1, n));
      setPage((cur) => {
        if (cur !== next) setLoading(true);
        return next;
      });
      localStorage.setItem(storageKey(book.id), String(next));
      window.scrollTo({ top: 0 });
    },
    [book.id, total],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') go(page + 1);
      if (e.key === 'ArrowLeft') go(page - 1);
      // Block the usual save / print shortcuts inside the reader.
      if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, page]);

  const src = (n: number) => `/api/books/${book.id}/pages/${n}`;
  const stamp = `${book.viewer} · IELTS GO`;

  return (
    <div className="select-none pt-1" onContextMenu={(e) => e.preventDefault()} onDragStart={(e) => e.preventDefault()}>
      <style>{'@media print { [data-reader] { display: none !important; } }'}</style>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/books/${shelfOf(book.category)}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> {r.back}
        </Link>
        <h1 className="ml-1 min-w-0 flex-1 truncate font-display text-lg font-semibold">{book.title}</h1>
      </div>

      <Toolbar page={page} total={total} zoom={zoom} setZoom={setZoom} go={go} />

      <div data-reader className="mt-4 overflow-x-auto pb-2">
        <div className="relative mx-auto transition-[width] duration-200" style={{ width: `${ZOOMS[zoom]}%` }}>
          <div className="relative overflow-hidden rounded-xl bg-white shadow-[var(--shadow-card)] ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={page}
              src={src(page)}
              alt={fmt(r.pageOf, { n: page, total })}
              draggable={false}
              onLoad={() => setLoading(false)}
              onError={() => setLoading(false)}
              className="pointer-events-none block h-auto w-full"
              data-testid="book-page"
            />
            {/* Watermark with the reader's identity */}
            <div aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-2 content-around justify-items-center overflow-hidden">
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className="-rotate-[28deg] whitespace-nowrap text-[clamp(9px,1.5vw,14px)] font-semibold text-black/[0.11]">
                  {stamp}
                </span>
              ))}
            </div>
            {loading && (
              <div className="absolute inset-0 grid place-items-center bg-white/60" role="status">
                <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
                  <Loader2 className="size-4 animate-spin" aria-hidden /> {r.loading}
                </span>
              </div>
            )}
          </div>
          {/* Preload the next page */}
          {page < total && <link rel="prefetch" href={src(page + 1)} as="image" />}
        </div>
      </div>

      <Toolbar page={page} total={total} zoom={zoom} setZoom={setZoom} go={go} />
      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-ink-faint">
        <ShieldCheck className="size-3.5" aria-hidden /> {r.protected}
      </p>
    </div>
  );
}

function Toolbar({ page, total, zoom, setZoom, go }: { page: number; total: number; zoom: number; setZoom: (z: number) => void; go: (n: number) => void }) {
  const { t } = useI18n();
  const r = t.books.reader;
  const btn = 'grid size-10 place-items-center rounded-xl text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-40';
  return (
    <div className="glass mt-4 flex items-center justify-between gap-2 rounded-2xl px-2 py-1.5">
      <div className="flex items-center gap-1">
        <button type="button" className={btn} onClick={() => go(page - 1)} disabled={page <= 1} aria-label={r.prev}>
          <ChevronLeft className="size-5" />
        </button>
        <form
          className="flex items-center gap-1.5 text-sm tabular-nums text-ink-soft"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Number(new FormData(e.currentTarget).get('p'));
            if (v) go(v);
          }}
        >
          <input
            key={page}
            name="p"
            type="number"
            min={1}
            max={total}
            defaultValue={page}
            aria-label={r.goTo}
            className="w-14 rounded-lg border border-line bg-surface px-2 py-1 text-center text-sm font-semibold text-ink outline-none focus:border-brand"
          />
          <span>/ {total}</span>
        </form>
        <button type="button" className={btn} onClick={() => go(page + 1)} disabled={page >= total} aria-label={r.next}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" className={btn} onClick={() => setZoom(Math.max(0, zoom - 1))} disabled={zoom === 0} aria-label={r.zoomOut}>
          <ZoomOut className="size-5" />
        </button>
        <span className={cn('w-12 text-center text-xs font-semibold tabular-nums text-ink-soft')}>{ZOOMS[zoom]}%</span>
        <button type="button" className={btn} onClick={() => setZoom(Math.min(ZOOMS.length - 1, zoom + 1))} disabled={zoom === ZOOMS.length - 1} aria-label={r.zoomIn}>
          <ZoomIn className="size-5" />
        </button>
      </div>
    </div>
  );
}
