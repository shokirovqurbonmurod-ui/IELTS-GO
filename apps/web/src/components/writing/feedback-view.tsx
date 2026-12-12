'use client';

import { Fragment } from 'react';
import { BadgeCheck, Info, Sparkles, UserCheck, Volume2 } from 'lucide-react';
import { isIeltsWriting, type TeacherReview, type WritingFeedback, type WritingKind } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { speakLines, useSpeechSupported } from '@/components/learning/speech';

/** The learner's text with the phrases the feedback corrects underlined. */
export function MarkedText({ text, marks }: { text: string; marks: string[] }) {
  const phrases = [...new Set(marks.map((m) => m.trim()).filter((m) => m.length > 1 && text.includes(m)))].sort((a, b) => b.length - a.length);
  if (!phrases.length) return <p className="whitespace-pre-wrap text-[15px] leading-7">{text}</p>;
  const re = new RegExp(`(${phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return (
    <p className="whitespace-pre-wrap text-[15px] leading-7" data-testid="marked-text">
      {text.split(re).map((part, i) =>
        phrases.includes(part) ? (
          <mark key={i} className="rounded bg-danger/15 px-0.5 text-inherit underline decoration-danger/60 decoration-wavy underline-offset-4">
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </p>
  );
}

export function FeedbackView({ feedback, kind, score, review, text, textLabel }: { feedback: WritingFeedback; kind: WritingKind; score: number | null; review: TeacherReview | null; text: string; textLabel?: string }) {
  const { t } = useI18n();
  const w = t.writing;
  const voice = useSpeechSupported();
  const ielts = isIeltsWriting(kind);
  const crit = w.criteria as Record<string, string>;
  const rejected = review?.status === 'REJECTED';
  return (
    <div data-testid="feedback">
      {review && (
        <div className={`mb-5 rounded-2xl border p-4 text-sm ${rejected ? 'border-warning/40 bg-warning/10' : 'border-success/40 bg-success/10'}`} data-testid="teacher-review" data-status={review.status}>
          <p className="flex items-center gap-2 font-semibold">
            <UserCheck className="size-4" aria-hidden /> {w.review.statuses[review.status]}
            {review.reviewer && <span className="font-normal text-ink-soft">· {review.reviewer}</span>}
            {review.reviewedAt && <span className="ml-auto text-xs font-normal text-ink-faint">{tashkentDateTime(review.reviewedAt)}</span>}
          </p>
          {review.note && <p className="mt-1 whitespace-pre-wrap">{review.note}</p>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-5">
        <ProgressRing value={score != null ? (score / 9) * 100 : 60} size={120} label={w.estimate}>
          <span className="text-center">
            <span className="block font-display text-3xl font-bold" data-testid="score">{rejected ? '—' : ielts ? (score ?? '—') : (feedback.cefr ?? score ?? '—')}</span>
            <span className="block text-[10px] uppercase tracking-wider text-ink-faint">{ielts ? 'band' : feedback.cefr ? 'CEFR' : ''}</span>
          </span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">
            {review && review.status !== 'REJECTED' ? <BadgeCheck className="size-4 text-success" aria-hidden /> : <Sparkles className="size-4 text-brand" aria-hidden />}
            {review?.status === 'ADJUSTED' ? fmt(w.adjusted, { n: score ?? '' }) : review?.status === 'APPROVED' ? w.approved : w.aiEstimate}
          </p>
          <p className="mt-1 text-sm" data-testid="fb-summary">{feedback.summary}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {feedback.criteria.map((c) => (
          <div key={c.key} className="rounded-2xl border border-line p-4">
            <p className="flex items-center justify-between text-sm font-semibold">
              {crit[c.key]} <span className="tabular-nums text-brand">{c.score}</span>
            </p>
            <ProgressBar value={(c.score / 9) * 100} className="mt-2" label={crit[c.key]} />
            <p className="mt-2 text-sm text-ink-soft">{c.comment}</p>
          </div>
        ))}
      </div>

      <section className="mt-6">
        <h3 className="font-display font-semibold">{textLabel ?? w.yourText}</h3>
        <div className="mt-2 rounded-2xl border border-line bg-surface/60 p-4">
          <MarkedText text={text} marks={feedback.corrections.map((c) => c.original)} />
        </div>
      </section>

      {feedback.corrections.length > 0 && (
        <section className="mt-6">
          <h3 className="font-display font-semibold">{w.corrections}</h3>
          <ul className="mt-2 space-y-2">
            {feedback.corrections.map((c, i) => (
              <li key={i} className="rounded-2xl border border-line p-3 text-sm" data-testid="correction">
                <p>
                  <span className="text-danger line-through decoration-danger/60">{c.original}</span> → <b className="text-success">{c.corrected}</b>
                </p>
                <p className="mt-1 text-ink-soft">{c.why}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {feedback.vocabulary.length > 0 && (
        <section className="mt-6">
          <h3 className="font-display font-semibold">{w.vocabulary}</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {feedback.vocabulary.map((v, i) => (
              <li key={i} className="rounded-2xl border border-line p-3 text-sm">
                <p>
                  {v.basic} → <b className="text-brand">{v.better}</b>
                </p>
                <p className="mt-1 italic text-ink-soft">{v.example}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {feedback.improved && (
        <section className="mt-6 rounded-2xl bg-brand/5 p-4">
          <h3 className="flex items-center gap-2 font-display font-semibold">
            <Sparkles className="size-4 text-brand" aria-hidden /> {w.improved}
          </h3>
          <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{feedback.improved}</p>
          {voice && (
            <button type="button" onClick={() => speakLines([{ text: feedback.improved }], { rate: 0.95 })} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
              <Volume2 className="size-4" aria-hidden /> {w.listen}
            </button>
          )}
        </section>
      )}
      <p className="mt-5 flex gap-2 text-xs text-ink-faint">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {w.disclaimer}
      </p>
    </div>
  );
}
