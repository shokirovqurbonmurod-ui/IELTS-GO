'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Search, Type } from 'lucide-react';
import { CEFR_LEVELS, type GrammarTopicSummary } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { Badge, EmptyState } from '@/components/ui/misc';

export function GrammarIndex({ topics }: { topics: GrammarTopicSummary[] }) {
  const { t } = useI18n();
  const g = t.study.grammar;
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const shown = needle ? topics.filter((x) => `${x.title} ${x.summary ?? ''}`.toLowerCase().includes(needle)) : topics;
  if (!topics.length) return <div className="mt-8"><EmptyState icon={<Type className="size-6" />} title={g.empty} /></div>;
  return (
    <div className="mt-6 space-y-8">
      <label className="relative block max-w-sm">
        <span className="sr-only">{g.search}</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={g.search}
          className="h-11 w-full rounded-xl border border-line-strong bg-surface-solid/70 pl-10 pr-3 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </label>
      {CEFR_LEVELS.map((level) => {
        const list = shown.filter((x) => x.level === level);
        if (!list.length) return null;
        return (
          <section key={level} aria-labelledby={`g-${level}`}>
            <div className="flex items-baseline gap-3">
              <h2 id={`g-${level}`} className="font-display text-xl font-bold">
                <span className="mr-2 rounded-lg bg-brand-gradient px-2 py-0.5 text-sm text-white">{level}</span>
              </h2>
              <span className="text-sm text-ink-faint">{fmt(g.topics, { n: list.length })}</span>
            </div>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((x, i) => (
                <li key={x.slug}>
                  <Link
                    href={`/grammar/${x.slug}`}
                    data-testid="grammar-topic"
                    className="glass group flex h-full flex-col rounded-2xl border border-line p-4 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg hover:shadow-brand/10"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet/12 font-display text-sm font-bold text-violet">{i + 1}</span>
                      {x.lesson?.completed && (
                        <Badge tone="success">
                          <CheckCircle2 className="size-3.5" aria-hidden /> {g.practised}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-3 font-display text-lg font-semibold leading-snug group-hover:text-brand">{x.title}</p>
                    {x.summary && <p className="mt-1 text-sm text-ink-soft">{x.summary}</p>}
                    {x.lesson && <p className="mt-auto pt-3 text-xs text-ink-faint">{fmt(g.unit, { n: x.lesson.unit })} · {x.lesson.title}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
