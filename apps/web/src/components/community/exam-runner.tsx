'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, Clock, Info, RotateCcw, Send, Trophy, XCircle } from 'lucide-react';
import type { ExamResult, ExamSession, ExamSummary } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button, LinkButton } from '@/components/ui/button';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { QuestionInput, isAnswered, tfngLabel, toApiValue } from '@/components/learning/lesson-player';
import { pick } from '@/components/learning/lesson-blocks';
import { startExamAction, submitExamAction } from '@/app/(focus)/exam/actions';

type Answers = Record<string, string | null>;
const store = (id: string) => `ielts-go:exam:${id}`;

function ErrorNote({ code }: { code?: string }) {
  const { t } = useI18n();
  if (!code) return null;
  return (
    <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
      {(t.errors as Record<string, string>)[code] ?? t.errors.unknown}
    </p>
  );
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Intro → timed test (one question per screen, auto-submit at 00:00) → result. */
export function ExamRunner({ exam }: { exam: ExamSummary }) {
  const { t } = useI18n();
  const e = t.community.exams;
  const [session, setSession] = useState<ExamSession | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const start = () =>
    startTransition(async () => {
      setError(undefined);
      const r = await startExamAction(exam.slug);
      if (r.ok) {
        setResult(null);
        setSession(r.data);
      } else setError(r.error);
    });

  if (result) return <ExamResultView result={result} onRetry={start} retrying={pending} />;
  if (session) return <ExamSheet session={session} onDone={setResult} onExpired={() => { setSession(null); setError('exam.expired'); }} />;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="relative overflow-hidden p-6 sm:p-10" data-testid="exam-intro">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand/15 blur-3xl" />
        <span className="grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand">
          <ClipboardCheck className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">{exam.title}</h1>
        {exam.description && <p className="mt-2 max-w-xl text-ink-soft">{exam.description}</p>}
        <dl className="mt-6 grid grid-cols-3 gap-3">
          {[
            [e.questions, exam.questionCount],
            [e.time, fmt(e.minutes, { n: exam.timeLimitMin })],
            [e.passMark, `${exam.passScorePct}%`],
          ].map(([k, v]) => (
            <div key={String(k)} className="rounded-2xl border border-line bg-surface/60 px-4 py-3">
              <dt className="text-xs text-ink-soft">{k}</dt>
              <dd className="mt-1 font-display text-xl font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-6 space-y-2 text-sm text-ink-soft">
          {e.rules.map((r) => (
            <li key={r} className="flex gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {r}
            </li>
          ))}
        </ul>
        <p className="mt-5 flex gap-2 rounded-xl bg-surface-muted px-4 py-3 text-xs text-ink-soft">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {e.estimate}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={start} loading={pending} icon={<ArrowRight className="size-5" aria-hidden />} data-testid="exam-start">
            {exam.inProgress ? e.resume : e.start}
          </Button>
          <LinkButton href="/exams" variant="ghost" size="lg">
            {e.back}
          </LinkButton>
        </div>
        <ErrorNote code={error} />
      </Card>
    </motion.div>
  );
}

function ExamSheet({ session, onDone, onExpired }: { session: ExamSession; onDone: (r: ExamResult) => void; onExpired: () => void }) {
  const { t } = useI18n();
  const e = t.community.exams;
  const qs = session.questions;
  const [answers, setAnswers] = useState<Answers>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem(store(session.attemptId)) ?? '{}') as Answers;
    } catch {
      return {};
    }
  });
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(() => new Date(session.deadlineAt).getTime() - Date.now());
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const sent = useRef(false);

  useEffect(() => {
    localStorage.setItem(store(session.attemptId), JSON.stringify(answers));
  }, [answers, session.attemptId]);

  const submit = useCallback(() => {
    if (sent.current) return;
    sent.current = true;
    startTransition(async () => {
      setError(undefined);
      const r = await submitExamAction(session.attemptId, {
        answers: qs.map((q) => ({ questionId: q.id, value: isAnswered(q, answers[q.id]) ? toApiValue(q, answers[q.id] ?? null) : null })),
      });
      if (r.ok) {
        localStorage.removeItem(store(session.attemptId));
        onDone(r.data);
      } else if (r.error === 'exam.expired') {
        localStorage.removeItem(store(session.attemptId));
        onExpired();
      } else {
        sent.current = false;
        setError(r.error);
      }
    });
  }, [answers, qs, session.attemptId, onDone, onExpired]);

  useEffect(() => {
    const deadline = new Date(session.deadlineAt).getTime();
    const id = setInterval(() => setLeft(deadline - Date.now()), 500);
    return () => clearInterval(id);
  }, [session.deadlineAt]);
  useEffect(() => {
    if (left <= 0) submit();
  }, [left, submit]);

  const done = qs.filter((q) => isAnswered(q, answers[q.id])).length;
  const q = qs[i]!;
  const low = left < 60_000;

  return (
    <div data-testid="exam-sheet">
      <div className="glass sticky top-2 z-10 flex items-center gap-3 rounded-2xl border border-line px-4 py-3">
        <span className="text-sm font-semibold" data-testid="exam-counter">
          {i + 1} / {qs.length}
        </span>
        <ProgressBar value={(done / qs.length) * 100} className="flex-1" label={fmt(e.answered, { n: done, total: qs.length })} />
        <span
          className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-semibold tabular-nums', low ? 'animate-pulse bg-danger/15 text-danger' : 'bg-surface-muted')}
          data-testid="exam-timer"
          role="timer"
          aria-label={e.timeLeft}
        >
          <Clock className="size-4" aria-hidden /> {mmss(left)}
        </span>
      </div>

      <motion.div key={q.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
        <Card className="mt-4 min-h-64 p-6 sm:p-8" data-testid="question" data-qid={q.id} data-type={q.type}>
          <QuestionInput q={q} value={answers[q.id] ?? null} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} disabled={pending} />
        </Card>
      </motion.div>

      <nav aria-label={e.questions} className="mt-4 flex flex-wrap gap-1.5">
        {qs.map((x, n) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setI(n)}
            data-answered={isAnswered(x, answers[x.id]) || undefined}
            aria-current={n === i ? 'step' : undefined}
            className={cn(
              'grid size-9 place-items-center rounded-xl border text-sm font-semibold tabular-nums transition-colors',
              n === i ? 'border-brand bg-brand text-white' : isAnswered(x, answers[x.id]) ? 'border-brand/40 bg-brand/10 text-brand' : 'border-line text-ink-soft hover:border-brand/50',
            )}
          >
            {n + 1}
          </button>
        ))}
      </nav>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0} icon={<ArrowLeft className="size-4" aria-hidden />}>
          {e.prev}
        </Button>
        {i < qs.length - 1 ? (
          <Button variant="secondary" onClick={() => setI((n) => n + 1)} icon={<ArrowRight className="size-4" aria-hidden />} data-testid="exam-next">
            {e.next}
          </Button>
        ) : null}
        <Button
          className="ml-auto"
          onClick={() => {
            if (done < qs.length && !window.confirm(fmt(e.confirmUnanswered, { n: qs.length - done }))) return;
            submit();
          }}
          loading={pending}
          icon={<Send className="size-4" aria-hidden />}
          data-testid="exam-submit"
        >
          {e.finish}
        </Button>
      </div>
      <ErrorNote code={error} />
    </div>
  );
}

function ExamResultView({ result, onRetry, retrying }: { result: ExamResult; onRetry: () => void; retrying: boolean }) {
  const { t, locale } = useI18n();
  const e = t.community.exams;
  const p = t.learning.player;
  const skills = t.study.progress.skillNames as Record<string, string>;
  return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} data-testid="exam-result" data-score={result.scorePct}>
      <Card className="p-6 text-center sm:p-10">
        <div className="mx-auto w-fit">
          <ProgressRing value={result.scorePct} size={140} label={`${Math.round(result.scorePct)}%`}>
            <span className="font-display text-3xl font-bold tabular-nums">{Math.round(result.scorePct)}%</span>
          </ProgressRing>
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold">{result.passed ? e.passed : e.notPassed}</h1>
        <p className="mt-1 text-ink-soft">
          {fmt(e.scoreLine, { correct: result.correct, total: result.total, pass: result.passScorePct })}
        </p>
        {result.xp > 0 && (
          <Badge tone="success" className="mt-3">
            <Trophy className="mr-1 size-3.5" aria-hidden /> +{result.xp} XP
          </Badge>
        )}
        <div className="mx-auto mt-6 grid max-w-md gap-2">
          {result.skills.map((s) => (
            <div key={s.skill} className="flex items-center gap-3 text-sm">
              <span className="w-28 text-left text-ink-soft">{skills[s.skill] ?? s.skill}</span>
              <ProgressBar value={(s.correct / Math.max(1, s.total)) * 100} className="flex-1" label={skills[s.skill] ?? s.skill} />
              <span className="w-12 text-right font-semibold tabular-nums">
                {s.correct}/{s.total}
              </span>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-6 flex max-w-lg gap-2 rounded-xl bg-surface-muted px-4 py-3 text-left text-xs text-ink-soft">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {e.estimate}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={onRetry} loading={retrying} icon={<RotateCcw className="size-4" aria-hidden />} data-testid="exam-retry">
            {e.retry}
          </Button>
          <LinkButton href="/exams" variant="secondary">
            {e.back}
          </LinkButton>
        </div>
      </Card>

      <h2 className="mt-8 font-display text-lg font-semibold">{e.review}</h2>
      <ol className="mt-3 space-y-2">
        {result.items.map((it, n) => (
          <li key={it.questionId} className={cn('rounded-2xl border px-4 py-3 text-sm', it.correct ? 'border-success/30 bg-success/5' : 'border-danger/30 bg-danger/5')} data-testid="review-item">
            <p className="flex gap-2 font-medium">
              {it.correct ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />}
              <span className="whitespace-pre-line">
                {n + 1}. {it.prompt}
              </span>
            </p>
            {!it.correct && it.expected && <p className="ml-6 mt-1 text-ink-soft">{fmt(p.correctAnswer, { answer: tfngLabel(it.expected, p.tfng) })}</p>}
            {it.explanation && <p className="ml-6 mt-1 text-ink-soft">{pick(it.explanation, locale)}</p>}
          </li>
        ))}
      </ol>
    </motion.div>
  );
}
