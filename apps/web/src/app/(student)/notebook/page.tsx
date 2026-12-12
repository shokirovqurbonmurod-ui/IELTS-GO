import type { Metadata } from 'next';
import { NotebookPen } from 'lucide-react';
import { notebookQuerySchema, type NotebookList } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { NotebookView } from '@/components/notebook/notebook-view';

export const metadata: Metadata = { title: 'Notebook' };

export default async function NotebookPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const parsed = notebookQuerySchema.safeParse({ q: sp.q || undefined, tag: sp.tag || undefined, status: sp.status || undefined, sort: sp.sort || undefined });
  const query = parsed.success ? parsed.data : {};
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v) as [string, string][]).toString();
  const [{ t }, list] = await Promise.all([getDictionary(), apiFetch<NotebookList>(`/notebook${qs ? `?${qs}` : ''}`)]);
  const n = t.notebook;
  return (
    <div className="mx-auto max-w-6xl">
      <section className="glass relative overflow-hidden rounded-3xl border border-line p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-amber-500/20 blur-3xl" />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
          <NotebookPen className="size-3.5" aria-hidden /> {n.badge}
        </span>
        <h1 className="relative mt-3 font-display text-3xl font-bold tracking-tight">{n.title}</h1>
        <p className="relative mt-1 max-w-2xl text-sm text-ink-soft">{n.subtitle}</p>
      </section>
      <NotebookView list={list} query={query} />
    </div>
  );
}
