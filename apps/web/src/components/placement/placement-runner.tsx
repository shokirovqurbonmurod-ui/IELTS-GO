'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, CircleDashed, Clock, Info, RotateCcw, X } from 'lucide-react';
import { CEFR_LEVELS, isBlockPassed, type PlacementState } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Button, buttonClasses } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { startPlacementAction, submitPlacementBlockAction } from '@/app/(focus)/actions';

type InProgress = Extract<PlacementState, { status: 'in_progress' }>;
type Done = Extract<PlacementState, { status: 'done' }>;

function ErrorNote({ code }: { code?: string }) {
  const { t } = useI18n();
  if (!code) return null;
  return (
    <p role="alert" className="mt-5 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
      {(t.errors as Record<string, string>)[code] ?? t.errors.unknown}
    </p>
  );
}

export function PlacementRunner({ initial }: { initial: PlacementState }) {
  const [state, setState] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const start = () =>
    startTransition(async () => {
      setError(undefined);
      const res = await startPlacementAction();
      if (res.ok) setState(res.data);
      else setError(res.error);
    });

  if (state.status === 'not_started') return <Intro onStart={start} pending={pending} error={error} />;
  if (state.status === 'done') return <Result state={state} onRetake={start} pending={pending} error={error} />;
  return <Block key={`${state.attemptId}-${state.level}`} state={state} onNext={setState} />;
}

/* ------------------------------------------------------------------ */

function Intro({ onStart, pending, error }: { onStart: () => void; pending: boolean; error?: string }) {
  const { t } = useI18n();
  const p = t.placement;
  return (
    <div className="pt-4 sm:pt-10">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand">{p.title}</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{p.introTitle}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">{p.introText}</p>

      <div className="mt-8 flex gap-2" aria-hidden>
        {CEFR_LEVELS.map((l, i) => (
          <div key={l} className="flex-1">
            <div className="h-2 rounded-full bg-brand-gradient" style={{ opacity: 0.35 + i * 0.16 }} />
            <p className="mt-2 text-center text-xs font-semibold text-ink-soft">{l}</p>
          </div>
        ))}
      </div>

      <ul className="glass mt-8 space-y-3 rounded-2xl p-6">
        {p.rules.map((r) => (
          <li key={r} className="flex items-start gap-3">
            <Check className="mt-0.5 size-5 shrink-0 text-brand" />
            <span>{r}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-2 text-sm text-ink-faint">
        <Info className="mt-0.5 size-4 shrink-0" /> {p.estimateNote}
      </p>
      <ErrorNote code={error} />
      <Button size="lg" className="mt-8 w-full sm:w-auto" onClick={onStart} loading={pending}>
        {p.start} <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Ticks every 5 s on the client; renders nothing time-dependent on the server (no hydration mismatch). */
function subscribeClock(cb: () => void) {
  const id = setInterval(cb, 5_000);
  return () => clearInterval(id);
}

function useMinutesLeft(deadlineAt: string): number | null {
  return useSyncExternalStore(
    subscribeClock,
    () => Math.max(0, Math.ceil((new Date(deadlineAt).getTime() - Date.now()) / 60_000)),
    () => null,
  );
}

/** dd.mm.yyyy in Tashkent time — identical on server and client, unlike locale ICU data. */
function formatDate(iso: string) {
  const d = new Date(new Date(iso).getTime() + 5 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

function Block({ state, onNext }: { state: InProgress; onNext: (s: PlacementState) => void }) {
  const { t } = useI18n();
  const p = t.placement;
  const [index, setIndex] = useState(0);
  /** questionId → optionId, or null for "I don't know". */
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const minutesLeft = useMinutesLeft(state.deadlineAt);
  const submitted = useRef(false);

  const q = state.questions[index]!;
  const total = state.questions.length;
  const chosen = q.id in answers;
  const isLast = index === total - 1;

  const submit = useCallback(
    (final: Record<string, string | null>) => {
      if (submitted.current) return;
      submitted.current = true;
      startTransition(async () => {
        setError(undefined);
        const res = await submitPlacementBlockAction(state.attemptId, {
          answers: state.questions.map((x) => ({ questionId: x.id, optionId: final[x.id] ?? null })),
        });
        if (res.ok) onNext(res.data);
        else {
          submitted.current = false;
          setError(res.error);
        }
      });
    },
    [state, onNext],
  );

  // Time is up: hand in what we have; the server finishes the test.
  useEffect(() => {
    if (minutesLeft === 0) submit(answers);
  }, [minutesLeft, answers, submit]);

  const choose = (optionId: string | null) => setAnswers((a) => ({ ...a, [q.id]: optionId }));
  const next = () => (isLast ? submit(answers) : setIndex(index + 1));

  // Keyboard: 1–4 pick an option, 0 = "I don't know", Enter = next.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (pending || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (e.key >= '1' && e.key <= '9' && q.options[n - 1]) choose(q.options[n - 1]!.id);
      else if (e.key === '0') choose(null);
      else if (e.key === 'Enter' && chosen) next();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="pt-2 sm:pt-6">
      {/* Level stepper + timer */}
      <div className="flex items-center gap-3">
        <ol className="flex flex-1 gap-1.5" aria-label={fmt(p.levelBlock, { level: state.level })}>
          {CEFR_LEVELS.map((l, i) => (
            <li key={l} className="flex-1">
              <div
                className={cn(
                  'h-1.5 rounded-full transition-colors',
                  i < state.blockIndex ? 'bg-success' : i === state.blockIndex ? 'bg-brand-gradient' : 'bg-surface-muted',
                )}
              />
              <span className={cn('mt-1.5 block text-center text-[11px] font-semibold', i === state.blockIndex ? 'text-brand' : 'text-ink-faint')}>{l}</span>
            </li>
          ))}
        </ol>
        <span
          className={cn(
            'glass inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold tabular-nums',
            minutesLeft !== null && minutesLeft <= 5 && 'text-danger',
          )}
        >
          <Clock className="size-4" /> {minutesLeft === null ? '…' : fmt(p.timeLeft, { m: minutesLeft })}
        </span>
      </div>

      <div className="mt-8 flex items-center justify-between text-sm">
        <span className="font-semibold text-brand">{fmt(p.levelBlock, { level: state.level })}</span>
        <span className="text-ink-soft">{fmt(p.question, { n: index + 1, total })}</span>
      </div>
      <ProgressBar value={((index + (chosen ? 1 : 0)) / total) * 100} className="mt-2" label={fmt(p.question, { n: index + 1, total })} />

      <AnimatePresence mode="wait">
        <motion.div
          key={q.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
          className="mt-6"
        >
          {q.passage && (
            <blockquote className="glass mb-5 rounded-2xl border-l-4 border-brand p-5 text-[15px] leading-relaxed text-ink-soft" lang="en">
              {q.passage}
            </blockquote>
          )}
          <h1 className="font-display text-2xl font-bold leading-snug tracking-tight sm:text-3xl" lang="en">
            {q.prompt}
          </h1>

          <div role="radiogroup" aria-label={q.prompt} className="mt-6 grid gap-3 sm:grid-cols-2">
            {q.options.map((o, i) => {
              const active = answers[q.id] === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={pending}
                  onClick={() => choose(o.id)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl p-4 text-left text-[15px] font-medium transition-transform',
                    active ? 'bg-brand-gradient text-white shadow-[0_12px_30px_-14px_var(--brand)]' : 'glass hover:-translate-y-0.5',
                  )}
                  lang="en"
                >
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold',
                      active ? 'bg-white/20' : 'bg-surface-muted text-ink-soft',
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  {o.text}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            role="radio"
            aria-checked={answers[q.id] === null}
            disabled={pending}
            onClick={() => choose(null)}
            className={cn(
              'mt-3 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors',
              answers[q.id] === null ? 'bg-ink text-surface-solid' : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
            )}
          >
            <CircleDashed className="size-4" /> {p.dontKnow}
          </button>
        </motion.div>
      </AnimatePresence>

      <ErrorNote code={error} />

      <div className="mt-10 flex justify-end">
        <Button size="lg" className="w-full sm:w-auto sm:min-w-44" onClick={next} disabled={!chosen} loading={pending}>
          {pending ? p.submitting : isLast ? p.finishBlock : p.next}
          {!pending && <ArrowRight className="size-4" />}
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Result({ state, onRetake, pending, error }: { state: Done; onRetake: () => void; pending: boolean; error?: string }) {
  const { t } = useI18n();
  const p = t.placement;
  const { estimate, blocks, completedAt } = state.result;
  const nextLevel = CEFR_LEVELS[CEFR_LEVELS.indexOf(estimate.level) + 1];
  const date = formatDate(completedAt);

  return (
    <div className="pt-4 sm:pt-8">
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-[2rem] bg-brand-gradient p-8 text-center text-white sm:p-12"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/15 blur-3xl" aria-hidden />
        <p className="relative text-sm font-semibold uppercase tracking-[0.14em] text-white/80">{p.resultTitle}</p>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 160 }}
          className="relative mt-3 font-display text-7xl font-extrabold tracking-tight sm:text-8xl"
          data-testid="placement-level"
        >
          {estimate.level}
        </motion.p>
        <p className="relative mt-1 text-xl font-semibold">{t.onboarding.cefr[estimate.level]}</p>
        <p className="relative mx-auto mt-4 max-w-md text-white/85">
          {estimate.starter ? p.starterText : fmt(p.resultText, { level: estimate.level })}
        </p>
        {nextLevel && (
          <div className="relative mx-auto mt-6 max-w-sm text-left">
            <p className="mb-2 text-sm text-white/85">{fmt(p.nextLevelProgress, { level: nextLevel, pct: estimate.nextLevelProgressPct })}</p>
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-white" style={{ width: `${estimate.nextLevelProgressPct}%` }} />
            </div>
          </div>
        )}
      </motion.section>

      <section className="glass mt-6 rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold">{p.breakdown}</h2>
        <ul className="mt-4 divide-y divide-line">
          {CEFR_LEVELS.map((l) => {
            const b = blocks.find((x) => x.level === l);
            const passed = b && isBlockPassed(b);
            return (
              <li key={l} className="flex items-center gap-4 py-3">
                <span
                  className={cn(
                    'grid size-9 place-items-center rounded-xl text-sm font-bold',
                    !b ? 'bg-surface-muted text-ink-faint' : passed ? 'bg-success/15 text-success' : 'bg-danger/10 text-danger',
                  )}
                >
                  {l}
                </span>
                <span className="flex-1 text-sm font-medium">{t.onboarding.cefr[l]}</span>
                <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
                  {!b ? p.notReached : fmt(p.correctOf, { correct: b.correct, total: b.total })}
                  {b && (passed ? <Check className="size-4 text-success" /> : <X className="size-4 text-danger" />)}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-ink-faint">{fmt(p.completedOn, { date })}</p>
      </section>

      <p className="mt-4 flex items-start gap-2 text-sm text-ink-faint">
        <Info className="mt-0.5 size-4 shrink-0" /> {p.estimateNote}
      </p>
      <ErrorNote code={error} />

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/dashboard" className={buttonClasses('primary', 'lg', 'sm:flex-1')}>
          {p.toDashboard} <ArrowRight className="size-4" />
        </Link>
        <Button variant="secondary" size="lg" onClick={onRetake} loading={pending} icon={<RotateCcw className="size-4" />}>
          {p.retake}
        </Button>
      </div>
      <p className="mt-2 text-center text-xs text-ink-faint sm:text-right">{p.retakeHint}</p>
    </div>
  );
}
