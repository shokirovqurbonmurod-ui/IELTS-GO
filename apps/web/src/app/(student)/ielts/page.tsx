import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, GraduationCap, Headphones, Info, ListChecks, Mic, PenLine, Trophy } from 'lucide-react';
import type { MockTestSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';

export const metadata: Metadata = { title: 'IELTS' };

export default async function IeltsPage() {
  const [{ t }, tests] = await Promise.all([getDictionary(), apiFetch<MockTestSummary[]>('/ielts/listening')]);
  const L = t.ielts;
  const skills = [
    { href: '/reading?ielts=1', icon: BookOpen, ...L.reading, tone: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
    { href: '/writing', icon: PenLine, ...L.writing, tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
    { href: '/speaking', icon: Mic, ...L.speaking, tone: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <section className="glass relative overflow-hidden rounded-3xl border border-line p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-brand/20 blur-3xl" />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
          <GraduationCap className="size-3.5" aria-hidden /> {L.badge}
        </span>
        <h1 className="relative mt-3 font-display text-3xl font-bold tracking-tight">{L.title}</h1>
        <p className="relative mt-1 max-w-2xl text-sm text-ink-soft">{L.subtitle}</p>
      </section>

      <h2 className="mt-8 flex items-center gap-2 font-display text-xl font-bold">
        <Headphones className="size-5 text-emerald-500" aria-hidden /> {L.listening.title}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">{L.listening.desc}</p>
      <ul className="mt-4 grid gap-4 md:grid-cols-2" data-testid="mock-list">
        {tests.map((m, i) => (
          <li key={m.slug} className="glass flex flex-col rounded-3xl border border-line p-5" data-testid="mock-item" data-slug={m.slug}>
            <div className="flex items-start justify-between gap-3">
              <div className={cn('grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white', i % 2 ? 'from-violet-500 to-indigo-600' : 'from-emerald-500 to-teal-600')}>
                <Headphones className="size-6" aria-hidden />
              </div>
              {m.bestBand != null ? (
                <span className="rounded-2xl bg-brand/10 px-3 py-1.5 text-center" data-testid="best-band">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-brand">{L.result.band}</span>
                  <span className="font-display text-2xl font-extrabold text-brand">{m.bestBand.toFixed(1)}</span>
                </span>
              ) : (
                <Badge>{m.inProgress ? L.listening.inProgress : L.listening.none}</Badge>
              )}
            </div>
            <h3 className="mt-4 font-display text-lg font-bold">{m.title}</h3>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
              <span className="inline-flex items-center gap-1"><ListChecks className="size-3.5" aria-hidden /> {m.parts} × {m.questions / Math.max(1, m.parts)} = {m.questions}</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> ~30 min</span>
              {m.attempts > 0 && <span className="inline-flex items-center gap-1"><Trophy className="size-3.5" aria-hidden /> {fmt(L.listening.attempts, { n: m.attempts })}</span>}
            </p>
            {m.last && <p className="mt-2 text-sm text-ink-soft">{fmt(L.listening.last, { band: m.last.band.toFixed(1), raw: m.last.raw })}</p>}
            <div className="mt-auto pt-5">
              <LinkButton href={`/ielts/listening/${m.slug}`} className="w-full" icon={<ArrowRight className="size-4" aria-hidden />} data-testid="mock-start">
                {m.inProgress ? L.listening.resume : m.attempts ? L.listening.again : L.listening.start}
              </LinkButton>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 font-display text-xl font-bold">{L.more}</h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {skills.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="glass group flex h-full flex-col rounded-3xl border border-line p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]">
              <span className={cn('grid size-10 place-items-center rounded-xl', s.tone)}>
                <s.icon className="size-5" aria-hidden />
              </span>
              <span className="mt-3 font-display font-bold">{s.title}</span>
              <span className="mt-1 flex-1 text-sm text-ink-soft">{s.desc}</span>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                {s.cta} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 space-y-2 rounded-2xl border border-line bg-surface-muted/60 p-4 text-sm text-ink-soft">
        <p className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {L.estimate}</p>
        <p className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {L.original}</p>
      </div>
    </div>
  );
}
