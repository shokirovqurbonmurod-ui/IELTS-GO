'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, Clock, LogOut, PenLine, Users, Video } from 'lucide-react';
import type { MyClass } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { tashkentDateTime } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { scheduleText } from './schedule';
import { joinClassAction, leaveClassAction, submitAnswerAction } from '@/app/(student)/groups/actions';

const err = (t: ReturnType<typeof useI18n>['t'], code?: string) => (code ? ((t.errors as Record<string, string>)[code] ?? t.errors.unknown) : null);
type Hw = MyClass['assignments'][number];

function Homework({ a }: { a: Hw }) {
  const { t } = useI18n();
  const g = t.classes.groups;
  const [answer, setAnswer] = useState(a.answer ?? '');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();
  const [now] = useState(() => Date.now());
  const overdue = a.dueAt && new Date(a.dueAt).getTime() < now && a.status === 'pending';
  const tone = a.status === 'reviewed' || a.status === 'done' ? 'success' : a.status === 'submitted' ? 'brand' : 'warning';
  return (
    <li className="py-3" data-testid="homework" data-status={a.status}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium">
            {a.type === 'lesson' ? <BookOpen className="size-4 text-brand" aria-hidden /> : <PenLine className="size-4 text-violet" aria-hidden />} {a.title}
          </p>
          {a.description && <p className="mt-0.5 whitespace-pre-line text-sm text-ink-soft">{a.description}</p>}
          {a.dueAt && (
            <p className={cn('mt-0.5 flex items-center gap-1 text-xs', overdue ? 'text-danger' : 'text-ink-faint')}>
              <Clock className="size-3.5" aria-hidden /> {fmt(g.due, { date: tashkentDateTime(a.dueAt) })} {overdue && `· ${g.overdue}`}
            </p>
          )}
        </div>
        <Badge tone={tone}>
          {g.status[a.status]}
          {a.score != null ? ` · ${a.score}%` : ''}
        </Badge>
      </div>
      {a.type === 'lesson' && a.lesson && a.status === 'pending' && (
        <Link href={`/lesson/${a.lesson.id}`} className="mt-2 inline-flex text-sm font-semibold text-brand hover:underline">
          {g.openLesson}: {a.lesson.title} →
        </Link>
      )}
      {a.note && (
        <p className="mt-2 rounded-xl bg-success/10 px-3 py-2 text-sm">
          <span className="font-semibold">{g.feedback}:</span> {a.note}
        </p>
      )}
      {a.type === 'text' && a.status !== 'reviewed' && (
        <form
          className="mt-2 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              setError(undefined);
              setNotice(undefined);
              const r = await submitAnswerAction(a.id, answer);
              if (!r.ok) setError(r.error);
              else setNotice(g.submitted);
            });
          }}
        >
          <label className="block">
            <span className="sr-only">{g.answer}</span>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={4}
              maxLength={5000}
              placeholder={g.answer}
              className="w-full rounded-xl border border-line-strong bg-surface-solid/70 px-3.5 py-2.5 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <Button size="sm" type="submit" loading={pending} disabled={!answer.trim()}>
            {a.status === 'submitted' ? g.resubmit : g.submit}
          </Button>
          {error && <p role="alert" className="text-sm text-danger">{err(t, error)}</p>}
          {notice && <p role="status" className="text-sm text-success">{notice}</p>}
        </form>
      )}
      {a.type === 'text' && a.status === 'reviewed' && a.answer && <p className="mt-2 whitespace-pre-line rounded-xl bg-surface-muted px-3 py-2 text-sm text-ink-soft">{a.answer}</p>}
    </li>
  );
}

export function MyGroups({ classes }: { classes: MyClass[] }) {
  const { t } = useI18n();
  const g = t.classes.groups;
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();

  return (
    <div className="mt-6 space-y-5">
      <Card>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              setError(undefined);
              setNotice(undefined);
              const r = await joinClassAction(code.trim().toUpperCase());
              if (!r.ok) return setError(r.error);
              setNotice(fmt(g.joined, { name: r.name }));
              setCode('');
            });
          }}
        >
          <div className="min-w-48 flex-1">
            <Field label={g.code} hint={g.codeHint} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} className="font-mono uppercase tracking-[0.3em]" data-testid="join-code" />
          </div>
          <Button type="submit" loading={pending} disabled={code.trim().length !== 6} icon={<Users className="size-4" aria-hidden />}>
            {g.joinCta}
          </Button>
        </form>
        {error && <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">{err(t, error)}</p>}
        {notice && <p role="status" className="mt-3 rounded-xl bg-success/10 px-4 py-2.5 text-sm font-medium text-success">{notice}</p>}
      </Card>

      {classes.length === 0 ? (
        <p className="text-center text-sm text-ink-faint">{g.empty}</p>
      ) : (
        classes.map((c) => <GroupCard key={c.id} c={c} />)
      )}
    </div>
  );
}

function GroupCard({ c }: { c: MyClass }) {
  const { t } = useI18n();
  const g = t.classes.groups;
  const [pending, start] = useTransition();
  const done = c.assignments.filter((a) => a.status === 'done' || a.status === 'reviewed').length;
  return (
    <Card data-testid="group-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">{c.level ?? ''}</p>
          <h2 className="font-display text-xl font-bold">{c.name}</h2>
          <p className="text-sm text-ink-soft">{fmt(t.classes.teacher, { name: c.teacher })}</p>
          <p className="mt-1 text-sm text-ink-soft">{scheduleText(t, c.scheduleDays, c.scheduleTime, c.durationMin)}</p>
          {c.description && <p className="mt-1 text-sm text-ink-faint">{c.description}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          {c.meetingUrl && (
            <a href={c.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-gradient px-4 text-sm font-semibold text-white" data-testid="meeting-link">
              <Video className="size-4" aria-hidden /> {t.classes.join}
            </a>
          )}
          {c.attendance.total > 0 && (
            <span className="flex items-center gap-1 text-xs text-ink-soft">
              <CheckCircle2 className="size-3.5" aria-hidden /> {fmt(g.attendance, { present: c.attendance.present, total: c.attendance.total })}
            </span>
          )}
        </div>
      </div>
      <div className="mt-4 border-t border-line pt-3">
        <CardHeader title={`${g.homework} · ${done}/${c.assignments.length}`} />
        {c.assignments.length === 0 ? (
          <p className="mt-2 text-sm text-ink-faint">{g.noHomework}</p>
        ) : (
          <ul className="divide-y divide-line">
            {c.assignments.map((a) => (
              <Homework key={a.id} a={a} />
            ))}
          </ul>
        )}
      </div>
      <div className="mt-3 text-right">
        <Button
          size="sm"
          variant="ghost"
          loading={pending}
          icon={<LogOut className="size-4" aria-hidden />}
          onClick={() => {
            if (window.confirm(fmt(g.confirmLeave, { name: c.name }))) start(async () => void (await leaveClassAction(c.id)));
          }}
        >
          {g.leave}
        </Button>
      </div>
    </Card>
  );
}
