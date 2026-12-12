import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Info, PenLine } from 'lucide-react';
import type { WritingSubmissionView } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';
import { FeedbackView, MarkedText } from '@/components/writing/feedback-view';
import { WritingMetricsRow } from '@/components/writing/metrics';

export const metadata: Metadata = { title: 'Writing feedback' };

const NOTES = ['unavailable', 'limit', 'skipped', 'failed'] as const;

export default async function SubmissionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ t }, s] = await Promise.all([
    getDictionary(),
    apiFetch<WritingSubmissionView>(`/writing/submissions/${id}`).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      throw e;
    }),
  ]);
  const w = t.writing;
  const fresh = sp.new === '1';
  const xp = Number(sp.xp) > 0 ? Number(sp.xp) : 0;
  const note = NOTES.find((n) => n === sp.note);

  return (
    <div className="mx-auto max-w-3xl pb-10" data-testid="submission">
      <LinkButton href="/writing" variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
        {w.back}
      </LinkButton>
      <Card className="mt-3 p-6 sm:p-8">
        <div className="flex flex-wrap items-start gap-3">
          {fresh && (
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="size-6" aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="brand">{s.level}</Badge>
              <Badge>{w.kinds[s.kind]}</Badge>
              {fresh && xp > 0 && <Badge tone="success">+{xp} XP</Badge>}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">{fresh ? w.done : s.taskTitle}</h1>
            <p className="text-sm text-ink-soft">
              {fresh && `${s.taskTitle} · `}
              {tashkentDateTime(s.submittedAt)} · {fmt(w.wordCount, { n: s.wordCount, min: s.minWords })}
            </p>
          </div>
        </div>
        {s.wordCount < s.minWords && <p className="mt-4 rounded-xl bg-warning/10 px-3 py-2 text-sm" data-testid="under-min">{fmt(w.underMin, { min: s.minWords })}</p>}
        <div className="mt-5">
          <WritingMetricsRow m={s.metrics} />
        </div>
      </Card>

      <Card className="mt-4 p-6 sm:p-8">
        {s.feedback ? (
          <FeedbackView feedback={s.feedback} kind={s.kind} score={s.score} review={s.review} text={s.text} />
        ) : (
          <>
            <p className="flex gap-2 rounded-xl bg-surface-muted px-4 py-3 text-sm" data-testid="fb-note">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {w.notes[note ?? 'none']}
            </p>
            <h2 className="mt-5 font-display font-semibold">{w.yourText}</h2>
            <div className="mt-2 rounded-2xl border border-line bg-surface/60 p-4">
              <MarkedText text={s.text} marks={[]} />
            </div>
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          <LinkButton href={`/write/${s.taskId}`} icon={<PenLine className="size-4" aria-hidden />} data-testid="write-again">
            {w.again}
          </LinkButton>
          <LinkButton href="/writing" variant="secondary">
            {w.allTasks}
          </LinkButton>
        </div>
      </Card>
    </div>
  );
}
