'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { Archive, BookOpen, Check, ClipboardList, Copy, PenLine, RefreshCw, Send, Settings, Trash2, UserMinus, Users, Video, X } from 'lucide-react';
import type { ClassDetail } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { tashkentDate, tashkentDateTime } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { selectClass } from '@/components/admin/pager';
import { ClassForm } from './class-form';
import { ClassTelegram } from '@/components/telegram/class-telegram';
import {
  archiveClassAction,
  attendanceSheetAction,
  createAssignmentAction,
  deleteAssignmentAction,
  newCodeAction,
  removeMemberAction,
  saveAttendanceAction,
} from '@/app/(student)/mentor/actions';

type Tab = 'members' | 'attendance' | 'homework' | 'telegram' | 'settings';
type Lesson = { id: string; title: string; level: string; unit: number };
const today = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
const useErr = () => {
  const { t } = useI18n();
  return (code?: string) => (code ? ((t.errors as Record<string, string>)[code] ?? t.errors.unknown) : null);
};

export function ClassWorkspace({ c, lessons, canAssign }: { c: ClassDetail; lessons: Lesson[]; canAssign: boolean }) {
  const { t } = useI18n();
  const m = t.classes.mentor;
  const [tab, setTab] = useState<Tab>('members');
  const [copied, setCopied] = useState(false);
  const tabs: { key: Tab; icon: typeof Users }[] = [
    { key: 'members', icon: Users },
    { key: 'attendance', icon: Check },
    { key: 'homework', icon: ClipboardList },
    { key: 'telegram', icon: Send },
    { key: 'settings', icon: Settings },
  ];
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-xl bg-surface-muted px-3 py-2 text-sm">
          {m.code}: <span className="font-mono text-base font-bold tracking-[0.25em]" data-testid="join-code">{c.joinCode}</span>
        </span>
        <Button
          size="sm"
          variant="secondary"
          icon={<Copy className="size-4" aria-hidden />}
          onClick={() => navigator.clipboard?.writeText(c.joinCode).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)))}
        >
          {copied ? m.copied : m.copy}
        </Button>
        {c.meetingUrl && (
          <a href={c.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-xl bg-brand-gradient px-3 text-sm font-semibold text-white">
            <Video className="size-4" aria-hidden /> {t.classes.join}
          </a>
        )}
      </div>
      <div role="tablist" className="grid grid-cols-5 gap-1 rounded-xl bg-surface-muted p-1 text-xs sm:text-sm">
        {tabs.map(({ key, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn('flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 font-medium sm:flex-row sm:gap-1.5 sm:px-3', tab === key ? 'bg-surface-solid shadow-sm' : 'text-ink-soft')}
          >
            <Icon className="size-4 shrink-0" aria-hidden /> <span className="max-w-full truncate">{m.tabs[key]}</span>
          </button>
        ))}
      </div>
      {tab === 'members' && <Members c={c} />}
      {tab === 'attendance' && <AttendanceTab c={c} />}
      {tab === 'homework' && <HomeworkTab c={c} lessons={lessons} canAssign={canAssign} />}
      {tab === 'telegram' && <ClassTelegram classId={c.id} />}
      {tab === 'settings' && <SettingsTab c={c} />}
    </div>
  );
}

function Members({ c }: { c: ClassDetail }) {
  const { t } = useI18n();
  const m = t.classes.mentor;
  const err = useErr();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  if (!c.members.length) return <Card><p className="text-sm text-ink-faint">{fmt(m.noMembers, { code: c.joinCode })}</p></Card>;
  return (
    <Card className="p-0">
      <ul className="divide-y divide-line" data-testid="member-list">
        {c.members.map((s) => (
          <li key={s.userId} className="flex flex-wrap items-center gap-3 px-4 py-3" data-testid="member-row">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{s.fullName || s.email}</p>
              <p className="truncate text-xs text-ink-soft">{s.email}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {s.level && <Badge>{s.level}</Badge>}
              <Badge tone="brand">{fmt(m.xpWeek, { n: s.xpWeek })}</Badge>
              <Badge>{fmt(m.lessons, { n: s.lessonsCompleted })}</Badge>
              {s.attendancePct != null && <Badge tone={s.attendancePct >= 80 ? 'success' : 'warning'}>{fmt(m.attendancePct, { n: s.attendancePct })}</Badge>}
              <span className="self-center text-ink-faint">{s.lastActive ? fmt(m.lastActive, { date: s.lastActive.split('-').reverse().join('.') }) : m.never}</span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-danger hover:text-danger"
              disabled={pending}
              aria-label={`${m.remove}: ${s.fullName || s.email}`}
              icon={<UserMinus className="size-4" aria-hidden />}
              onClick={() => {
                if (window.confirm(fmt(m.confirmRemove, { name: s.fullName || s.email })))
                  start(async () => {
                    const r = await removeMemberAction(c.id, s.userId);
                    if (!r.ok) setError(r.error);
                  });
              }}
            />
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="px-4 pb-3 text-sm text-danger">{err(error)}</p>}
    </Card>
  );
}

function AttendanceTab({ c }: { c: ClassDetail }) {
  const { t } = useI18n();
  const m = t.classes.mentor;
  const err = useErr();
  const [date, setDate] = useState(today());
  const [marks, setMarks] = useState<Record<string, boolean | null>>({});
  const [names, setNames] = useState<{ userId: string; fullName: string }[]>([]);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    attendanceSheetAction(c.id, date).then((r) => {
      if (!alive) return;
      if (!r.ok) return setError(r.error);
      setNames(r.marks.map((x) => ({ userId: x.userId, fullName: x.fullName })));
      setMarks(Object.fromEntries(r.marks.map((x) => [x.userId, x.present])));
    });
    return () => {
      alive = false;
    };
  }, [c.id, date]);

  if (!c.members.length) return <Card><p className="text-sm text-ink-faint">{fmt(m.noMembers, { code: c.joinCode })}</p></Card>;
  const complete = names.every((n) => marks[n.userId] != null);
  return (
    <Card data-testid="attendance">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44">
          <Field label={m.date} type="date" value={date} max={today()} onChange={(e) => (setNotice(undefined), setDate(e.target.value || today()))} />
        </div>
        <Button size="sm" variant="secondary" onClick={() => setMarks(Object.fromEntries(names.map((n) => [n.userId, true])))}>
          {m.allPresent}
        </Button>
      </div>
      <ul className="mt-4 divide-y divide-line">
        {names.map((n) => (
          <li key={n.userId} className="flex items-center justify-between gap-3 py-2.5" data-testid="attendance-row">
            <span className="min-w-0 truncate">{n.fullName}</span>
            <span className="flex gap-1.5">
              {([true, false] as const).map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={marks[n.userId] === v}
                  onClick={() => setMarks((x) => ({ ...x, [n.userId]: v }))}
                  className={cn(
                    'flex h-9 items-center gap-1 rounded-lg border px-3 text-sm font-medium',
                    marks[n.userId] === v ? (v ? 'border-success bg-success/10 text-success' : 'border-danger bg-danger/10 text-danger') : 'border-line text-ink-soft',
                  )}
                >
                  {v ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />} {v ? m.present : m.absent}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{err(error)}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-success">{notice}</p>}
      <Button
        className="mt-4"
        loading={pending}
        disabled={!complete}
        onClick={() =>
          start(async () => {
            setError(undefined);
            const r = await saveAttendanceAction(c.id, { date, marks: names.map((n) => ({ userId: n.userId, present: !!marks[n.userId] })) });
            if (!r.ok) setError(r.error);
            else setNotice(m.attendanceSaved);
          })
        }
      >
        {m.saveAttendance}
      </Button>
      {c.attendanceDates.length > 0 && (
        <p className="mt-4 text-xs text-ink-faint">
          {m.recent}:{' '}
          {c.attendanceDates.map((d, i) => (
            <button key={d} className="text-brand hover:underline" onClick={() => setDate(d)}>
              {d.split('-').reverse().join('.')}
              {i < c.attendanceDates.length - 1 ? ', ' : ''}
            </button>
          ))}
        </p>
      )}
    </Card>
  );
}

function HomeworkTab({ c, lessons, canAssign }: { c: ClassDetail; lessons: Lesson[]; canAssign: boolean }) {
  const { t } = useI18n();
  const m = t.classes.mentor;
  const err = useErr();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'text' | 'lesson'>('text');
  const [lessonId, setLessonId] = useState(lessons[0]?.id ?? '');
  const [dueAt, setDueAt] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      {canAssign && (
        <Card>
          <form
            className="space-y-3"
            data-testid="homework-form"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                setError(undefined);
                setNotice(undefined);
                const r = await createAssignmentAction(c.id, {
                  title: title.trim(),
                  description: description.trim() || null,
                  type,
                  lessonId: type === 'lesson' ? lessonId : null,
                  // datetime-local is Tashkent wall time.
                  dueAt: dueAt ? new Date(`${dueAt}:00+05:00`).toISOString() : null,
                });
                if (!r.ok) return setError(r.error);
                setNotice(m.given);
                setTitle('');
                setDescription('');
                setDueAt('');
              });
            }}
          >
            <p className="font-semibold">{m.newHomework}</p>
            <div className="flex gap-1.5" role="radiogroup" aria-label={m.hwType}>
              {(['text', 'lesson'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={type === k}
                  onClick={() => setType(k)}
                  className={cn('flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium', type === k ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft')}
                >
                  {k === 'text' ? <PenLine className="size-4" aria-hidden /> : <BookOpen className="size-4" aria-hidden />} {k === 'text' ? m.typeText : m.typeLesson}
                </button>
              ))}
            </div>
            <Field label={m.hwTitle} value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} />
            {type === 'lesson' && (
              <label className="block space-y-1.5">
                <span className="block text-sm font-medium">{m.lesson}</span>
                <select value={lessonId} onChange={(e) => setLessonId(e.target.value)} className={`${selectClass} h-11 w-full`} data-testid="lesson-picker">
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.level} · {fmt(t.adminx.content.unit, { n: l.unit })} · {l.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block space-y-1.5">
              <span className="block text-sm font-medium">{m.hwDescription}</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={2000}
                className="w-full rounded-xl border border-line-strong bg-surface-solid/70 px-3.5 py-2.5 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <div className="w-64">
              <Field label={m.dueAt} type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </div>
            {error && <p role="alert" className="text-sm text-danger">{err(error)}</p>}
            {notice && <p role="status" className="text-sm text-success">{notice}</p>}
            <Button type="submit" loading={pending} disabled={title.trim().length < 2 || (type === 'lesson' && !lessonId)}>
              {m.give}
            </Button>
          </form>
        </Card>
      )}
      <Card className="p-0">
        {c.assignments.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{m.noHomework}</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="assignment-list">
            {c.assignments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                {a.type === 'lesson' ? <BookOpen className="size-5 shrink-0 text-brand" aria-hidden /> : <PenLine className="size-5 shrink-0 text-violet" aria-hidden />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{a.title}</p>
                  <p className="text-xs text-ink-faint">
                    {a.lesson ? `${a.lesson.title} · ` : ''}
                    {tashkentDate(a.createdAt)}
                    {a.dueAt ? ` → ${tashkentDateTime(a.dueAt)}` : ''}
                  </p>
                </div>
                <Badge tone="success">{fmt(m.progress, { done: a.done, total: a.total })}</Badge>
                {a.toReview > 0 && <Badge tone="warning">{fmt(m.toReview, { n: a.toReview })}</Badge>}
                <Link href={`/mentor/assignments/${a.id}`} className="text-sm font-semibold text-brand hover:underline">
                  {m.review}
                </Link>
                {canAssign && <DeleteAssignment id={a.id} classId={c.id} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function DeleteAssignment({ id, classId }: { id: string; classId: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={t.admin.roles.delete}
      className="text-danger hover:text-danger"
      loading={pending}
      icon={<Trash2 className="size-4" aria-hidden />}
      onClick={() => window.confirm(`${t.admin.roles.delete}?`) && start(async () => void (await deleteAssignmentAction(id, classId)))}
    />
  );
}

function SettingsTab({ c }: { c: ClassDetail }) {
  const { t } = useI18n();
  const m = t.classes.mentor;
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <Card>
        <ClassForm
          id={c.id}
          initial={{ name: c.name, level: c.level, description: c.description, meetingUrl: c.meetingUrl, scheduleDays: c.scheduleDays, scheduleTime: c.scheduleTime, durationMin: c.durationMin }}
        />
      </Card>
      <Card className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          loading={pending}
          icon={<RefreshCw className="size-4" aria-hidden />}
          onClick={() => window.confirm(m.confirmNewCode) && start(async () => void (await newCodeAction(c.id)))}
        >
          {m.newCode}
        </Button>
        <Button variant="ghost" icon={<Archive className="size-4" aria-hidden />} onClick={() => start(async () => void (await archiveClassAction(c.id, !c.archived)))}>
          {c.archived ? m.unarchive : m.archive}
        </Button>
      </Card>
    </div>
  );
}
