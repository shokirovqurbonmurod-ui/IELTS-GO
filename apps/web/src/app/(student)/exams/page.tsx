import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ClipboardCheck, Clock, Gauge, Info, ListChecks, Timer, Trophy, Zap } from 'lucide-react';
import type { ExamSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { tashkentDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Badge, EmptyState } from '@/components/ui/misc';

export const metadata: Metadata = { title: 'Test centre' };

const ICONS = [Gauge, ListChecks, Zap, Timer];
const TONES = ['from-sky-500/25 to-indigo-500/10', 'from-emerald-500/25 to-teal-500/10', 'from-amber-500/25 to-rose-500/10', 'from-fuchsia-500/25 to-violet-500/10'];

export default async function ExamsPage() {
  const [{ t }, exams] = await Promise.all([getDictionary(), apiFetch<ExamSummary[]>('/exams')]);
  const e = t.community.exams;
  const passed = exams.filter((x) => x.best != null && x.best >= x.passScorePct).length;
  const tries = exams.reduce((s, x) => s + x.attempts, 0);
  return (
    <div className="mx-auto max-w-5xl">
      <section className="glass relative overflow-hidden rounded-3xl border border-line p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-brand/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 size-56 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
              <ClipboardCheck className="size-3.5" aria-hidden /> {e.badge}
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{e.title}</h1>
            <p className="mt-1 max-w-xl text-sm text-ink-soft">{e.subtitle}</p>
          </div>
          <dl className="flex gap-3" data-testid="exam-stats">
            {[
              [e.statTests, exams.length],
              [e.statPassed, passed],
              [e.statTries, tries],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-2xl border border-line bg-surface/70 px-4 py-2.5 text-center">
                <dd className="font-display text-2xl font-bold tabular-nums">{v}</dd>
                <dt className="text-xs text-ink-soft">{k}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {exams.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<ClipboardCheck className="size-6" />} title={e.empty} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {exams.map((x, i) => {
            const Icon = ICONS[i % ICONS.length]!;
            const ok = x.best != null && x.best >= x.passScorePct;
            return (
              <li key={x.slug}>
                <Link
                  href={`/exam/${x.slug}`}
                  data-testid="exam-card"
                  data-slug={x.slug}
                  className="glass group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line p-5 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
                >
                  <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-br', TONES[i % TONES.length])} />
                  <div className="relative flex items-start justify-between gap-3">
                    <span className="grid size-12 place-items-center rounded-2xl bg-surface/80 text-brand shadow-sm">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <div className="flex gap-1.5">
                      {x.level && <Badge tone="brand">{x.level}</Badge>}
                      {x.inProgress && <Badge tone="warning">{e.inProgress}</Badge>}
                      {ok && (
                        <Badge tone="success">
                          <Trophy className="size-3" aria-hidden /> {e.passedBadge}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <h2 className="relative mt-4 font-display text-lg font-semibold">{x.title}</h2>
                  {x.description && <p className="relative mt-1 line-clamp-2 text-sm text-ink-soft">{x.description}</p>}
                  <p className="relative mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                    <span className="inline-flex items-center gap-1">
                      <ListChecks className="size-3.5" aria-hidden /> {fmt(e.nQuestions, { n: x.questionCount })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" aria-hidden /> {fmt(e.minutes, { n: x.timeLimitMin })}
                    </span>
                    <span>{fmt(e.passAt, { n: x.passScorePct })}</span>
                  </p>
                  <div className="relative mt-auto flex items-center justify-between gap-3 pt-5">
                    <span className="text-xs text-ink-soft" data-testid="exam-best">
                      {x.best != null ? fmt(e.bestLine, { best: Math.round(x.best), n: x.attempts, date: tashkentDate(x.last!.at) }) : e.notTried}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
                      {x.inProgress ? e.resume : x.attempts ? e.retry : e.start}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 flex gap-2 text-xs text-ink-soft">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {e.estimate}
      </p>
    </div>
  );
}
