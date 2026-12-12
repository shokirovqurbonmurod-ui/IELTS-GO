import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, GraduationCap, Headphones, Info, Repeat, Sparkles } from 'lucide-react';
import { CEFR_LEVELS, practiceQuerySchema, type PracticeKind, type PracticeSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Badge, EmptyState } from '@/components/ui/misc';

const TONE = ['from-sky-500/25 to-cyan-500/5', 'from-emerald-500/25 to-teal-500/5', 'from-amber-500/25 to-orange-500/5', 'from-violet-500/25 to-indigo-500/5', 'from-rose-500/25 to-pink-500/5'];

/** Shared list page for /reading and /listening. */
export async function PracticeList({ kind, searchParams }: { kind: PracticeKind; searchParams: Record<string, string | undefined> }) {
  const parsed = practiceQuerySchema.safeParse({ level: searchParams.level || undefined, ielts: searchParams.ielts || undefined });
  const q = parsed.success ? parsed.data : {};
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const [{ t }, items] = await Promise.all([getDictionary(), apiFetch<PracticeSummary[]>(`/practice/${kind}${qs ? `?${qs}` : ''}`)]);
  const p = t.practice;
  const k = p[kind];
  const Icon = kind === 'reading' ? BookOpen : Headphones;
  const base = `/${kind}`;
  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(Object.entries({ ...q, ...patch }).filter(([, v]) => v) as [string, string][]).toString();
    return `${base}${next ? `?${next}` : ''}`;
  };
  const done = items.filter((i) => i.attempts > 0).length;

  return (
    <div className="mx-auto max-w-6xl">
      <section className="glass relative overflow-hidden rounded-3xl border border-line p-6 sm:p-8">
        <div aria-hidden className={cn('pointer-events-none absolute -right-16 -top-24 size-72 rounded-full blur-3xl', kind === 'reading' ? 'bg-sky-500/20' : 'bg-emerald-500/20')} />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', kind === 'reading' ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400')}>
              <Icon className="size-3.5" aria-hidden /> {p.badge}
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{k.title}</h1>
            <p className="mt-1 text-sm text-ink-soft">{k.subtitle}</p>
          </div>
          <p className="rounded-2xl border border-line bg-surface/60 px-4 py-2 text-sm" data-testid="practice-progress">
            {fmt(p.progress, { done, total: items.length })}
          </p>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {[undefined, ...CEFR_LEVELS].map((l) => (
          <Link
            key={l ?? 'all'}
            href={href({ level: l })}
            aria-current={q.level === l ? 'page' : undefined}
            className={cn('rounded-full px-3 py-1.5 text-xs font-semibold', q.level === l ? 'bg-ink text-surface' : 'bg-surface-muted text-ink-soft hover:text-ink')}
          >
            {l ?? p.allLevels}
          </Link>
        ))}
        <span className="mx-1 h-5 w-px bg-line" aria-hidden />
        <Link
          href={href({ ielts: q.ielts ? undefined : '1' })}
          aria-current={q.ielts ? 'page' : undefined}
          className={cn('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium', q.ielts ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft hover:text-ink')}
        >
          <GraduationCap className="size-4" aria-hidden /> {p.ieltsOnly}
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<Icon className="size-6" />} title={p.empty} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i, n) => (
            <li key={i.id}>
              <Link
                href={`/practice/${kind}/${i.id}`}
                data-testid="practice-item"
                data-title={i.title}
                className="glass group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line p-5 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
              >
                <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-br', TONE[n % TONE.length])} />
                <div className="relative flex flex-wrap gap-1.5">
                  <Badge tone="brand">{i.level}</Badge>
                  {i.ielts && <Badge>IELTS</Badge>}
                  {i.best != null && (
                    <Badge tone="success">
                      <Sparkles className="size-3" aria-hidden /> {Math.round(i.best)}%
                    </Badge>
                  )}
                </div>
                <h2 className="relative mt-3 font-display text-lg font-semibold">{i.title}</h2>
                <p className="relative mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-xs text-ink-soft">
                  <span>{fmt(p.questionsN, { n: i.questions })}</span>
                  {i.minutes && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" aria-hidden /> {fmt(p.minutes, { n: i.minutes })}
                    </span>
                  )}
                  {i.wordCount && <span>{fmt(p.wordsN, { n: i.wordCount })}</span>}
                  {kind === 'listening' && (
                    <span className="inline-flex items-center gap-1">
                      <Repeat className="size-3.5" aria-hidden /> {i.maxPlays ? fmt(p.playsN, { n: i.maxPlays }) : p.playsAny}
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1 font-semibold text-brand">
                    {i.attempts ? p.again : p.start} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 flex gap-2 text-xs text-ink-faint">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {k.note}
      </p>
    </div>
  );
}
