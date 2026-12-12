import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Info, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import type { MockResult } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { tashkentDateTime } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/button';
import { ProgressRing } from '@/components/ui/progress';

export const metadata: Metadata = { title: 'IELTS result' };

export default async function MockResultPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ xp?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ t }, r] = await Promise.all([
    getDictionary(),
    apiFetch<MockResult>(`/ielts/attempts/${id}`).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      throw e;
    }),
  ]);
  const R = t.ielts.result;
  const xp = Math.max(0, Number(sp.xp) || 0);

  return (
    <div className="mx-auto max-w-5xl">
      <LinkButton href="/ielts" variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
        {R.back}
      </LinkButton>

      <section className="glass relative mt-3 overflow-hidden rounded-3xl border border-line p-6 sm:p-8" data-testid="mock-result">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <ProgressRing value={(r.band / 9) * 100} size={132} label={R.band}>
            <span className="text-center">
              <span className="block font-display text-4xl font-extrabold" data-testid="result-band">{r.band.toFixed(1)}</span>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{R.band}</span>
            </span>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-brand">{R.title}</p>
            <h1 className="mt-1 font-display text-2xl font-bold">{r.title}</h1>
            <p className="mt-1 text-lg font-semibold" data-testid="result-raw">{fmt(R.raw, { raw: r.raw, total: r.total })}</p>
            <p className="text-sm text-ink-soft">{fmt(R.taken, { date: tashkentDateTime(r.submittedAt) })}</p>
            {xp > 0 && (
              <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-sm font-bold text-amber-700 dark:text-amber-400">
                <Sparkles className="size-4" aria-hidden /> {fmt(R.xp, { n: xp })}
              </p>
            )}
          </div>
          <LinkButton href={`/ielts/listening/${r.slug}`} variant="secondary" icon={<RotateCcw className="size-4" aria-hidden />}>
            {R.again}
          </LinkButton>
        </div>
        <p className="relative mt-5 flex gap-2 text-xs text-ink-soft">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {t.ielts.estimate}
        </p>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title={R.byPart} />
          <ul className="mt-3 space-y-3" data-testid="result-parts">
            {r.parts.map((p) => (
              <li key={p.number}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{fmt(t.ielts.exam.part, { n: p.number })} · <span className="text-ink-soft">{p.title}</span></span>
                  <b className="tabular-nums">{p.correct}/{p.total}</b>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(p.correct / Math.max(1, p.total)) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title={R.byType} />
          <ul className="mt-3 space-y-3">
            {r.types.map((x) => (
              <li key={x.kind}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{R.types[x.kind]}</span>
                  <b className="tabular-nums">{x.correct}/{x.total}</b>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(x.correct / Math.max(1, x.total)) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title={R.review} />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm" data-testid="result-table">
            <thead className="text-xs uppercase tracking-wide text-ink-faint">
              <tr>
                <th className="py-2 pr-2">{R.n}</th>
                <th className="py-2 pr-2">{t.ielts.exam.answer}</th>
                <th className="py-2 pr-2">{R.yours}</th>
                <th className="py-2">{R.correct}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {r.items.map((i) => (
                <tr key={i.questionId} data-testid="result-row" data-correct={i.correct}>
                  <td className="py-2 pr-2 font-bold tabular-nums">{i.n}</td>
                  <td className="max-w-xs py-2 pr-2 text-ink-soft">{i.prompt.replace('___', '……')}</td>
                  <td className={cn('py-2 pr-2 font-medium', i.correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-danger')}>
                    <span className="inline-flex items-center gap-1">
                      {i.correct ? <CheckCircle2 className="size-4 shrink-0" aria-hidden /> : <XCircle className="size-4 shrink-0" aria-hidden />}
                      {i.given ?? <em className="font-normal text-ink-faint">{R.blank}</em>}
                    </span>
                    {i.tooLong && <span className="block text-xs text-amber-600">{R.tooLong}</span>}
                  </td>
                  <td className="py-2 font-semibold">{i.expected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-4">
        <CardHeader title={R.transcript} />
        <div className="mt-3 space-y-2">
          {r.transcript.map((p) => (
            <details key={p.number} className="rounded-2xl border border-line p-3" data-testid="transcript-part">
              <summary className="cursor-pointer font-semibold">{fmt(R.part, { n: p.number })}</summary>
              <ol className="mt-3 space-y-2 text-[15px] leading-relaxed">
                {p.lines.map((l, i) => (
                  <li key={i}>
                    {l.speaker && <b className={cn('mr-2', l.speaker === 'ANNOUNCER' ? 'text-ink-faint' : 'text-brand')}>{l.speaker}:</b>}
                    {l.text}
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </Card>
    </div>
  );
}
