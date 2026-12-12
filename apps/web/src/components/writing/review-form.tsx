'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { TeacherReview } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { reviewAction } from '@/app/(student)/mentor/reviews/actions';

const SCORES = Array.from({ length: 19 }, (_, i) => i / 2);

export function ReviewForm({ id, review, aiScore }: { id: string; review: TeacherReview; aiScore: number | null }) {
  const { t } = useI18n();
  const r = t.writing.review;
  const router = useRouter();
  const [status, setStatus] = useState<'APPROVED' | 'ADJUSTED' | 'REJECTED'>(review.status === 'PENDING' ? 'APPROVED' : review.status);
  const [score, setScore] = useState<number>(review.adjustedScore ?? aiScore ?? 5);
  const [note, setNote] = useState(review.note ?? '');
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      setError(undefined);
      const res = await reviewAction(id, { status, adjustedScore: status === 'ADJUSTED' ? score : null, note });
      if (res.ok) {
        setDone(true);
        router.refresh();
      } else setError(res.error);
    });

  return (
    <Card className="h-fit p-5 lg:sticky lg:top-4" data-testid="review-form">
      <h2 className="font-display font-semibold">{r.decision}</h2>
      <p className="mt-1 text-xs text-ink-soft">{r.decisionHint}</p>
      <fieldset className="mt-4 space-y-2">
        <legend className="sr-only">{r.decision}</legend>
        {(['APPROVED', 'ADJUSTED', 'REJECTED'] as const).map((s) => (
          <label key={s} className={cn('flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-sm', status === s ? 'border-brand bg-brand/5' : 'border-line')}>
            <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} className="mt-0.5 accent-[var(--color-brand)]" />
            <span>
              <b>{r.actions[s]}</b>
              <span className="block text-xs text-ink-soft">{r.actionHints[s]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {status === 'ADJUSTED' && (
        <label className="mt-3 block text-sm">
          {r.score}
          <select name="score" value={score} onChange={(e) => setScore(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-line-strong bg-surface px-3 py-2">
            {SCORES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="mt-3 block text-sm">
        {r.note}
        <textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} rows={4} maxLength={1000} className="mt-1 w-full rounded-xl border border-line-strong bg-surface px-3 py-2" placeholder={r.notePlaceholder} />
      </label>
      <Button className="mt-4 w-full" onClick={save} loading={pending} data-testid="review-save">
        {r.save}
      </Button>
      {done && !pending && <p className="mt-2 text-sm text-success" role="status">{r.saved}</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}
    </Card>
  );
}
