'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { BookOpenText, Clock, Headphones, Info, LogOut, Play, Send, Volume2 } from 'lucide-react';
import { IELTS_LISTENING_REVIEW_SEC, type MockGroupView, type MockPartView, type MockQuestionView, type MockSession, type MockTestSummary } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { speakLines, stopSpeaking, useSpeechSupported } from '@/components/learning/speech';
import { abandonMockAction, startMockAction, submitMockAction } from '@/app/(focus)/ielts/actions';

type Line = { speaker: string; text: string };
type Step = { part: number; kind: 'speak'; lines: Line[] } | { part: number; kind: 'pause'; sec: number };
type Answers = Record<string, string>;
type Saved = { answers: Answers; step: number };

const LOOK = /time to look at|now look at/i;

/**
 * The recording of each part is cut into "speak" and "pause" steps: when the announcer gives
 * reading time ("First you have some time to look at…", "Now look at questions…"), the audio stops for it.
 */
function buildSteps(parts: MockPartView[]): Step[] {
  const steps: Step[] = [];
  for (const p of parts) {
    let buf: Line[] = [];
    for (const line of p.lines) {
      buf.push(line);
      if (line.speaker === 'ANNOUNCER' && LOOK.test(line.text)) {
        steps.push({ part: p.number, kind: 'speak', lines: buf });
        steps.push({ part: p.number, kind: 'pause', sec: /first you have/i.test(line.text) ? p.preview : 20 });
        buf = [];
      }
    }
    if (buf.length) steps.push({ part: p.number, kind: 'speak', lines: buf });
  }
  return steps;
}

const storeKey = (attemptId: string) => `ielts-go:mock:${attemptId}`;
function load(attemptId: string): Saved | null {
  try {
    const raw = localStorage.getItem(storeKey(attemptId));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function clock(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/* ---------------- Questions ---------------- */

function GapInput({ q, value, onChange }: { q: MockQuestionView; value: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  const e = t.ielts.exam;
  const [before, after] = q.prompt.split('___');
  return (
    <li id={`q-${q.n}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5 text-[15px] leading-7">
      <span>{before}</span>
      <label className="relative inline-flex">
        <span className="sr-only">{`${e.answer} ${q.n}`}</span>
        <input
          value={value}
          onChange={(ev) => onChange(ev.target.value)}
          placeholder={String(q.n)}
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          data-testid={`q-input-${q.n}`}
          className={cn(
            'h-9 w-40 rounded-lg border bg-surface-solid px-3 text-center font-semibold text-ink outline-none transition placeholder:font-bold placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/20',
            value.trim() ? 'border-brand/50' : 'border-line',
          )}
        />
      </label>
      {after && <span>{after}</span>}
    </li>
  );
}

function ChoiceQuestion({ q, value, onChange }: { q: MockQuestionView; value: string; onChange: (v: string) => void }) {
  return (
    <li id={`q-${q.n}`} className="py-2">
      <p className="font-medium">
        <b className="mr-2 inline-grid min-w-7 place-items-center rounded-md bg-ink px-1.5 text-sm text-surface">{q.n}</b>
        {q.prompt}
      </p>
      <div className="mt-2 grid gap-1.5" role="radiogroup" aria-label={String(q.n)}>
        {q.options!.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            data-testid={`q-${q.n}-${o.letter}`}
            className={cn(
              'flex items-start gap-3 rounded-xl border px-3 py-2 text-left text-[15px] transition',
              value === o.id ? 'border-brand bg-brand/10' : 'border-line hover:bg-surface-muted',
            )}
          >
            <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold', value === o.id ? 'border-brand bg-brand text-white' : 'border-line text-ink-soft')}>{o.letter}</span>
            <span>{o.text}</span>
          </button>
        ))}
      </div>
    </li>
  );
}

function MatchQuestion({ q, value, onChange }: { q: MockQuestionView; value: string; onChange: (v: string) => void }) {
  return (
    <li id={`q-${q.n}`} className="flex flex-wrap items-center gap-3 py-2">
      <b className="inline-grid min-w-7 place-items-center rounded-md bg-ink px-1.5 text-sm text-surface">{q.n}</b>
      <span className="min-w-40 flex-1 text-[15px] font-medium">{q.prompt}</span>
      <span className="flex flex-wrap gap-1" role="radiogroup" aria-label={String(q.n)}>
        {q.options!.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            title={o.text}
            onClick={() => onChange(o.id)}
            data-testid={`q-${q.n}-${o.letter}`}
            className={cn('grid size-9 place-items-center rounded-lg border text-sm font-bold transition', value === o.id ? 'border-brand bg-brand text-white' : 'border-line hover:bg-surface-muted')}
          >
            {o.letter}
          </button>
        ))}
      </span>
    </li>
  );
}

function Group({ g, questions, answers, set }: { g: MockGroupView; questions: MockQuestionView[]; answers: Answers; set: (id: string, v: string) => void }) {
  const { t } = useI18n();
  const e = t.ielts.exam;
  const qs = questions.filter((q) => q.n >= g.from && q.n <= g.to);
  const completion = g.kind === 'form' || g.kind === 'notes' || g.kind === 'sentence';
  return (
    <section className="mt-6" data-testid="q-group">
      <h3 className="font-display text-base font-bold">{fmt(e.questionsRange, { from: g.from, to: g.to })}</h3>
      <p className="mt-1 text-sm text-ink-soft">
        {g.instructions}
        {g.maxWords && <span className="ml-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">{g.maxWords === 1 ? e.wordLimitOne : fmt(e.wordLimit, { n: g.maxWords })}</span>}
      </p>
      {g.letters && (
        <div className="mt-3 rounded-2xl border border-line bg-surface-muted/50 p-3">
          {g.title && <p className="mb-2 text-sm font-semibold">{g.title}</p>}
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {g.letters.map((l) => (
              <li key={l.letter} className="flex gap-2">
                <b className="w-4 text-brand">{l.letter}</b> {l.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className={cn('mt-3', completion && 'rounded-2xl border border-line bg-surface-solid/70 p-4')}>
        {completion && g.title && <p className="mb-2 text-center font-display font-bold tracking-wide">{g.title}</p>}
        <ul className={cn(completion ? 'divide-y divide-line/60' : 'space-y-1')}>
          {qs.map((q) =>
            q.kind === 'gap' ? (
              <GapInput key={q.id} q={q} value={answers[q.id] ?? ''} onChange={(v) => set(q.id, v)} />
            ) : q.kind === 'match' ? (
              <MatchQuestion key={q.id} q={q} value={answers[q.id] ?? ''} onChange={(v) => set(q.id, v)} />
            ) : (
              <ChoiceQuestion key={q.id} q={q} value={answers[q.id] ?? ''} onChange={(v) => set(q.id, v)} />
            ),
          )}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- Exam ---------------- */

export function ListeningExam({ test }: { test: MockTestSummary }) {
  const { t } = useI18n();
  const L = t.ielts;
  const e = L.exam;
  const router = useRouter();
  const supported = useSpeechSupported();

  const [session, setSession] = useState<MockSession | null>(null);
  const [stage, setStage] = useState<'intro' | 'starting' | 'running' | 'submitting'>('intro');
  const [error, setError] = useState<string | null>(null);
  const [resumed, setResumed] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [stepStartedAt, setStepStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [line, setLine] = useState(0);
  const [viewPart, setViewPart] = useState(1);
  const runRef = useRef(0);
  const answersRef = useRef<Answers>({});
  const submittedRef = useRef(false);

  const steps = useMemo(() => (session ? buildSteps(session.parts) : []), [session]);
  const current = steps[step];
  const phase: 'speak' | 'pause' | 'review' | null = stage === 'running' ? (current ? current.kind : 'review') : null;
  const allQuestions = useMemo(() => session?.parts.flatMap((p) => p.questions) ?? [], [session]);
  const answeredCount = allQuestions.filter((q) => (answers[q.id] ?? '').trim()).length;

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const advance = useCallback(() => {
    setStep((s) => {
      const next = s + 1;
      const nextPart = steps[next]?.part;
      if (nextPart) setViewPart(nextPart);
      return next;
    });
    setStepStartedAt(Date.now());
    setLine(0);
  }, [steps]);

  const submit = useCallback(async () => {
    if (!session || submittedRef.current) return;
    submittedRef.current = true;
    runRef.current++;
    stopSpeaking();
    setStage('submitting');
    const list = session.parts.flatMap((p) => p.questions).map((q) => ({ questionId: q.id, value: (answersRef.current[q.id] ?? '').trim() || null }));
    const r = await submitMockAction(session.attemptId, list);
    if (r.ok) {
      try {
        localStorage.removeItem(storeKey(session.attemptId));
      } catch {
        /* nothing to clean */
      }
      router.push(`/ielts/result/${r.data.attemptId}?xp=${r.data.xp}`);
    } else {
      submittedRef.current = false;
      setError(r.error);
      setStage('running');
    }
  }, [session, router]);

  // Plays the current recording segment, or counts down reading / checking time.
  useEffect(() => {
    if (stage !== 'running' || !current || current.kind !== 'speak') return;
    const token = ++runRef.current;
    speakLines(current.lines, {
      onLine: (i) => token === runRef.current && setLine(i),
      onEnd: () => token === runRef.current && advance(),
    });
    return () => {
      // Invalidates this segment's callbacks: cancelling speech fires onEnd/onerror.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      runRef.current++;
      stopSpeaking();
    };
  }, [stage, current, advance]);

  useEffect(() => {
    if (stage !== 'running' || phase === 'speak') return;
    const limit = phase === 'pause' && current?.kind === 'pause' ? current.sec : IELTS_LISTENING_REVIEW_SEC;
    const id = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n - stepStartedAt >= limit * 1000) {
        if (phase === 'pause') advance();
        else void submit();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [stage, phase, current, stepStartedAt, advance, submit]);

  // Progress survives a reload; recordings already heard are not replayed.
  useEffect(() => {
    if (!session || stage !== 'running') return;
    try {
      localStorage.setItem(storeKey(session.attemptId), JSON.stringify({ answers, step } satisfies Saved));
    } catch {
      /* private mode */
    }
  }, [session, stage, answers, step]);

  useEffect(() => {
    if (stage !== 'running') return;
    const warn = (ev: BeforeUnloadEvent) => ev.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [stage]);

  async function start() {
    setStage('starting');
    setError(null);
    const r = await startMockAction(test.slug);
    if (!r.ok) {
      setError(r.error);
      setStage('intro');
      return;
    }
    const s = r.data;
    const all = buildSteps(s.parts);
    const saved = load(s.attemptId);
    let first = 0;
    if (saved) {
      // A segment that was playing cannot be heard again: continue after it.
      first = Math.min(all.length, saved.step + (all[saved.step]?.kind === 'speak' ? 1 : 0));
      setAnswers(saved.answers ?? {});
      setResumed(true);
    }
    setSession(s);
    setStep(first);
    setViewPart(all[first]?.part ?? 1);
    setStepStartedAt(Date.now());
    setNow(Date.now());
    setStage('running');
  }

  async function leave() {
    if (!window.confirm(e.confirmExit)) return;
    runRef.current++;
    stopSpeaking();
    if (session) {
      await abandonMockAction(session.attemptId);
      try {
        localStorage.removeItem(storeKey(session.attemptId));
      } catch {
        /* nothing to clean */
      }
    }
    router.push('/ielts');
  }

  function sample() {
    speakLines([{ speaker: 'ANNOUNCER', text: e.sampleText }]);
  }

  const setAnswer = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));

  /* ---------- Intro ---------- */
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl" data-testid="mock-intro">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <Headphones className="size-3.5" aria-hidden /> IELTS · Listening
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{test.title}</h1>
        <Card className="mt-6">
          <h2 className="font-display text-lg font-bold">{e.introTitle}</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            {e.rules.map((r) => (
              <li key={r} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" aria-hidden /> {r}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="mt-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Volume2 className="size-5 text-brand" aria-hidden /> {e.soundCheck}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{e.soundHint}</p>
          {supported ? (
            <Button variant="secondary" className="mt-3" onClick={sample} icon={<Play className="size-4" aria-hidden />} data-testid="sound-check">
              {e.playSample}
            </Button>
          ) : (
            <p className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" data-testid="no-speech">
              {e.noSpeech}
            </p>
          )}
        </Card>
        {error && (
          <p className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert" data-testid="mock-error">
            {t.errors[error as keyof typeof t.errors] ?? t.errors.unknown}
          </p>
        )}
        <Button size="lg" className="mt-6 w-full" onClick={start} disabled={!supported} loading={stage === 'starting'} icon={<Headphones className="size-5" aria-hidden />} data-testid="mock-begin">
          {stage === 'starting' ? e.starting : test.inProgress ? L.listening.resume : e.startTest}
        </Button>
        <p className="mt-4 flex gap-2 text-xs text-ink-faint">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {L.original}
        </p>
      </div>
    );
  }

  /* ---------- Running ---------- */
  const part = session.parts.find((p) => p.number === viewPart) ?? session.parts[0]!;
  const elapsed = Math.max(0, now - stepStartedAt) / 1000;
  const remaining = phase === 'pause' && current?.kind === 'pause' ? current.sec - elapsed : IELTS_LISTENING_REVIEW_SEC - elapsed;
  const playingPart = current?.part ?? session.parts.length;
  const lineProgress = current?.kind === 'speak' ? ((line + 1) / current.lines.length) * 100 : 0;

  return (
    <div className="-mx-2 sm:mx-0" data-testid="mock-exam" data-phase={phase ?? stage} data-step={step}>
      <div className="glass sticky top-2 z-20 rounded-2xl border border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-bold">{session.title}</p>
            <p className="text-xs text-ink-soft" data-testid="answered">
              {fmt(e.answered, { n: answeredCount, total: allQuestions.length })}
            </p>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold tabular-nums',
              phase === 'speak' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : phase === 'pause' ? 'bg-sky-500/10 text-sky-700 dark:text-sky-400' : 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
            )}
            data-testid="mock-status"
          >
            {phase === 'speak' ? (
              <>
                <Headphones className="size-4 animate-pulse" aria-hidden /> {fmt(e.partOf, { n: playingPart, total: session.parts.length })} · {e.listeningNow}
              </>
            ) : phase === 'pause' ? (
              <>
                <BookOpenText className="size-4" aria-hidden /> {e.readTime} · {clock(remaining)}
              </>
            ) : (
              <>
                <Clock className="size-4" aria-hidden /> {e.reviewTime} · <span data-testid="review-clock">{clock(remaining)}</span>
              </>
            )}
          </span>
          {phase === 'review' && (
            <Button
              size="sm"
              loading={stage === 'submitting'}
              onClick={() => {
                const missing = allQuestions.length - answeredCount;
                if (missing > 0 && !window.confirm(fmt(e.confirmSubmit, { n: missing }))) return;
                void submit();
              }}
              icon={<Send className="size-4" aria-hidden />}
              data-testid="mock-submit"
            >
              {stage === 'submitting' ? e.submitting : e.submit}
            </Button>
          )}
          <button type="button" onClick={leave} className="grid size-9 place-items-center rounded-xl text-ink-faint hover:bg-surface-muted hover:text-danger" title={e.exit} aria-label={e.exit} data-testid="mock-exit">
            <LogOut className="size-4" />
          </button>
        </div>
        {phase === 'speak' && (
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
            <motion.div className="h-full rounded-full bg-emerald-500" animate={{ width: `${lineProgress}%` }} transition={{ duration: 0.4 }} />
          </div>
        )}
      </div>

      {resumed && <p className="mt-3 rounded-xl bg-sky-500/10 px-3 py-2 text-sm text-sky-700 dark:text-sky-300">{e.resumed}</p>}
      {error && (
        <p className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert" data-testid="mock-error">
          {t.errors[error as keyof typeof t.errors] ?? t.errors.unknown}
        </p>
      )}

      <Card className="mt-4" data-testid="mock-part" data-part={part.number}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold">{fmt(e.part, { n: part.number })}</h2>
          {phase === 'speak' && part.number === playingPart && <p className="text-xs text-ink-soft">{e.playingNote}</p>}
        </div>
        {part.groups.map((g) => (
          <Group key={g.from} g={g} questions={part.questions} answers={answers} set={setAnswer} />
        ))}
      </Card>

      <nav aria-label={e.nav} className="glass sticky bottom-2 z-20 mt-4 rounded-2xl border border-line p-2" data-testid="mock-nav">
        <div className="flex gap-2 overflow-x-auto">
          {session.parts.map((p) => {
            const done = p.questions.filter((q) => (answers[q.id] ?? '').trim()).length;
            return (
              <div key={p.number} className={cn('flex shrink-0 items-center gap-1 rounded-xl px-2 py-1', p.number === viewPart && 'bg-brand/10')}>
                <button type="button" onClick={() => setViewPart(p.number)} className="mr-1 text-xs font-bold" data-testid={`part-tab-${p.number}`}>
                  {fmt(e.part, { n: p.number })} <span className="font-normal text-ink-faint">{done}/{p.questions.length}</span>
                </button>
                <span className="hidden gap-0.5 sm:flex">
                  {p.questions.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setViewPart(p.number);
                        requestAnimationFrame(() => document.getElementById(`q-${q.n}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
                      }}
                      className={cn('grid size-6 place-items-center rounded-md text-[10px] font-bold', (answers[q.id] ?? '').trim() ? 'bg-brand text-white' : 'bg-surface-muted text-ink-faint')}
                      aria-label={String(q.n)}
                    >
                      {q.n}
                    </button>
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
