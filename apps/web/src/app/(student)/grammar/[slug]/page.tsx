import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowLeft, ArrowRight, Dumbbell } from 'lucide-react';
import type { GrammarTopicDetail } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Grammar' };

export default async function GrammarTopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) notFound();
  const [{ t, locale }, topic] = await Promise.all([
    getDictionary(),
    apiFetch<GrammarTopicDetail>(`/grammar/${slug}`).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      throw e;
    }),
  ]);
  const g = t.study.grammar;
  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/grammar" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {g.back}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge tone="brand">{topic.level}</Badge>
        {topic.lesson && <Badge>{fmt(g.unit, { n: topic.lesson.unit })}</Badge>}
      </div>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">{topic.title}</h1>
      {topic.summary && <p className="mt-1 text-ink-soft">{topic.summary}</p>}

      <Card className="mt-6">
        <p className="text-[15px] leading-relaxed text-ink" data-testid="explanation">
          {topic.explanation[locale] || topic.explanation.en}
        </p>
      </Card>

      {!!topic.rules.length && (
        <section className="mt-6">
          <h2 className="font-display text-lg font-semibold">{g.rules}</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {topic.rules.map((r) => (
                  <tr key={r.form}>
                    <th scope="row" className="w-2/5 bg-surface-muted px-4 py-3 text-left font-semibold">{r.form}</th>
                    <td className="bg-surface-solid/50 px-4 py-3 text-ink-soft">{r.example ?? r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {!!topic.mistakes.length && (
        <section className="mt-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <AlertTriangle className="size-5 text-warning" aria-hidden /> {g.mistakes}
          </h2>
          <ul className="mt-3 space-y-2">
            {topic.mistakes.map((m) => (
              <li key={m.wrong} className="rounded-2xl border border-line bg-surface-solid/60 px-4 py-3">
                <p>
                  <span className="text-danger line-through">{m.wrong}</span> <span className="text-ink-faint">→</span> <span className="font-semibold text-success">{m.right}</span>
                </p>
                {(m.why[locale] || m.why.en) && <p className="mt-1 text-sm text-ink-soft">{m.why[locale] || m.why.en}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {topic.lesson && (
        <LinkButton href={`/lesson/${topic.lesson.id}`} size="lg" className="mt-8" icon={<Dumbbell className="size-5" aria-hidden />}>
          {g.practise}
        </LinkButton>
      )}

      <nav className="mt-10 grid gap-3 border-t border-line pt-6 sm:grid-cols-2" aria-label={g.back}>
        {topic.prev ? (
          <Link href={`/grammar/${topic.prev.slug}`} className="rounded-2xl border border-line p-4 hover:border-brand/40">
            <span className="flex items-center gap-1 text-xs text-ink-faint"><ArrowLeft className="size-3.5" aria-hidden /> {g.prev}</span>
            <span className="mt-1 block font-semibold">{topic.prev.title}</span>
          </Link>
        ) : <span />}
        {topic.next && (
          <Link href={`/grammar/${topic.next.slug}`} className="rounded-2xl border border-line p-4 text-right hover:border-brand/40">
            <span className="flex items-center justify-end gap-1 text-xs text-ink-faint">{g.next} <ArrowRight className="size-3.5" aria-hidden /></span>
            <span className="mt-1 block font-semibold">{topic.next.title}</span>
          </Link>
        )}
      </nav>
    </article>
  );
}
