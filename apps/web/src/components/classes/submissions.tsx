'use client';

import { useState, useTransition } from 'react';
import type { AssignmentDetail, SubmissionRow } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { tashkentDateTime } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { gradeAction } from '@/app/(student)/mentor/actions';

function Row({ a, s, canGrade }: { a: AssignmentDetail; s: SubmissionRow; canGrade: boolean }) {
  const { t } = useI18n();
  const x = t.classes.assignment;
  const g = t.classes.groups;
  const [score, setScore] = useState(s.score != null ? String(s.score) : '');
  const [note, setNote] = useState(s.note ?? '');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();
  const tone = s.status === 'reviewed' || s.status === 'done' ? 'success' : s.status === 'submitted' ? 'warning' : 'neutral';
  return (
    <li className="py-3" data-testid="submission" data-email={s.email} data-status={s.status}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">{s.fullName || s.email}</p>
          <p className="text-xs text-ink-faint">
            {s.email}
            {s.submittedAt ? ` · ${tashkentDateTime(s.submittedAt)}` : ''}
          </p>
        </div>
        <Badge tone={tone}>
          {g.status[s.status]}
          {s.score != null ? ` · ${s.score}%` : ''}
        </Badge>
      </div>
      {a.type === 'text' && (s.answer ? <p className="mt-2 whitespace-pre-line rounded-xl bg-surface-muted px-3 py-2 text-sm">{s.answer}</p> : <p className="mt-1 text-sm text-ink-faint">{x.noAnswer}</p>)}
      {a.type === 'text' && s.answer && canGrade && (
        <form
          className="mt-2 grid gap-2 sm:grid-cols-[8rem_1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              setError(undefined);
              setNotice(undefined);
              const r = await gradeAction(a.id, s.userId, { score: Number(score), note: note.trim() || undefined });
              if (!r.ok) setError(r.error);
              else setNotice(x.graded);
            });
          }}
        >
          <Field label={x.score} type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} required />
          <Field label={x.note} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
          <Button type="submit" loading={pending} disabled={score === ''}>
            {x.grade}
          </Button>
          {error && <p role="alert" className="text-sm text-danger sm:col-span-3">{(t.errors as Record<string, string>)[error] ?? t.errors.unknown}</p>}
          {notice && <p role="status" className="text-sm text-success sm:col-span-3">{notice}</p>}
        </form>
      )}
    </li>
  );
}

export function Submissions({ a, canGrade }: { a: AssignmentDetail; canGrade: boolean }) {
  const { t } = useI18n();
  return (
    <Card className="mt-5">
      <CardHeader title={t.classes.assignment.answers} subtitle={a.type === 'lesson' ? t.classes.assignment.auto : undefined} />
      <ul className="mt-2 divide-y divide-line">
        {a.submissions.map((s) => (
          <Row key={s.userId} a={a} s={s} canGrade={canGrade} />
        ))}
      </ul>
    </Card>
  );
}
