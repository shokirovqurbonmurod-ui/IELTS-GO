import type { Metadata } from 'next';
import Link from 'next/link';
import { Layers, Search } from 'lucide-react';
import { CEFR_LEVELS, vocabQuerySchema, type VocabList } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { LinkButton } from '@/components/ui/button';
import { WordList } from '@/components/study/word-list';

export const metadata: Metadata = { title: 'Vocabulary' };

export default async function VocabularyPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const parsed = vocabQuerySchema.safeParse({ level: sp.level || undefined, filter: sp.filter || undefined, q: sp.q || undefined });
  const q = parsed.success ? parsed.data : { filter: 'all' as const };
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const [{ t }, data] = await Promise.all([getDictionary(), apiFetch<VocabList>(`/vocabulary${qs ? `?${qs}` : ''}`)]);
  const v = t.study.vocab;
  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(Object.entries({ ...q, ...patch }).filter(([, x]) => x && x !== 'all') as [string, string][]).toString();
    return `/vocabulary${next ? `?${next}` : ''}`;
  };
  const stats = [
    { k: 'total', n: data.stats.total },
    { k: 'started', n: data.stats.started },
    { k: 'mastered', n: data.stats.mastered },
    { k: 'due', n: data.stats.due },
  ] as const;
  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{v.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">{v.subtitle}</p>
        </div>
        <LinkButton href="/vocabulary/review" size="lg" icon={<Layers className="size-5" aria-hidden />}>
          {data.stats.due ? fmt(v.startN, { n: data.stats.due }) : v.start}
        </LinkButton>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="vocab-stats">
        {stats.map((s) => (
          <div key={s.k} className="glass rounded-2xl border border-line px-4 py-3">
            <dt className="text-xs font-medium text-ink-soft">{v.stats[s.k]}</dt>
            <dd className={cn('mt-1 font-display text-2xl font-bold tabular-nums', s.k === 'due' && s.n > 0 && 'text-warning')}>{s.n}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {(['all', 'new', 'learning', 'mastered', 'saved'] as const).map((f) => (
          <Link
            key={f}
            href={href({ filter: f })}
            aria-current={q.filter === f ? 'page' : undefined}
            className={cn('rounded-full border px-3.5 py-1.5 text-sm font-medium', q.filter === f ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft hover:text-ink')}
          >
            {v.filters[f]}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link href={href({ level: undefined })} className={cn('rounded-lg px-2.5 py-1 text-xs font-semibold', !('level' in q && q.level) ? 'bg-ink text-surface-solid' : 'bg-surface-muted text-ink-soft')}>
          {v.allLevels}
        </Link>
        {CEFR_LEVELS.map((l) => (
          <Link key={l} href={href({ level: l })} className={cn('rounded-lg px-2.5 py-1 text-xs font-semibold', 'level' in q && q.level === l ? 'bg-ink text-surface-solid' : 'bg-surface-muted text-ink-soft')}>
            {l}
          </Link>
        ))}
        <form action="/vocabulary" className="relative ml-auto w-full sm:w-72">
          {'level' in q && q.level && <input type="hidden" name="level" value={q.level} />}
          {q.filter !== 'all' && <input type="hidden" name="filter" value={q.filter} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            name="q"
            defaultValue={'q' in q ? q.q : ''}
            placeholder={v.search}
            aria-label={v.search}
            className="h-10 w-full rounded-xl border border-line-strong bg-surface-solid/70 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </form>
      </div>

      <WordList words={data.words} />
    </div>
  );
}
