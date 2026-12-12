'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, GalleryHorizontal, Check, CheckCircle2, Clock, Mic, PartyPopper, RotateCcw, Sparkles, Trophy, X, XCircle } from 'lucide-react';
import { countWords, type ClientQuestion, type CompleteLessonResult, type ExerciseResult, type LessonExerciseView, type LessonView } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button, LinkButton } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { completeLessonAction, submitExerciseAction } from '@/app/(focus)/actions';
import { LessonBlockView, pick } from './lesson-blocks';
import { LessonIcon } from './lesson-icon';
import { stopSpeaking } from './speech';
import { LessonSlides, toSlides } from './lesson-slides';

function ErrorNote({ code }: { code?: string }) {
  const { t } = useI18n();
  if (!code) return null;
  return (
    <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
      {(t.errors as Record<string, string>)[code] ?? t.errors.unknown}
    </p>
  );
}

export function LessonPlayer({ lesson }: { lesson: LessonView }) {
  const { t } = useI18n();
  const l = t.learning;
  const p = l.player;
  const startedAt = useRef<number>(0);
  const [attempted, setAttempted] = useState<Set<string>>(() => new Set(lesson.exercises.filter((e) => e.best).map((e) => e.id)));
  const [result, setResult] = useState<CompleteLessonResult | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startedAt.current = Date.now();
    return () => stopSpeaking();
  }, []);

  const allAttempted = lesson.exercises.every((e) => attempted.has(e.id));
  // Theory goes on slides; unit tests (intro only) open straight on the questions.
  const hasSlides = !lesson.isUnitTest && toSlides(lesson.blocks).length > 2;
  const [view, setView] = useState<'slides' | 'practice' | 'page'>('slides');
  const showPractice = !hasSlides || view !== 'slides';

  const finish = () =>
    startTransition(async () => {
      setError(undefined);
      const timeSpentSec = Math.min(4 * 3600, Math.max(0, Math.round((Date.now() - startedAt.current) / 1000)));
      const res = await completeLessonAction(lesson.id, { timeSpentSec });
      if (res.ok) {
        setResult(res.data);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else setError(res.error);
    });

  if (result) return <ResultPanel lesson={lesson} result={result} onRetry={() => setResult(null)} />;

  return (
    <article className="pt-2">
      <Link href="/learning" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {p.backToPath}
      </Link>

      <header className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">
          {lesson.course.level} · {fmt(l.unit, { n: lesson.unit.number })}: {lesson.unit.title}
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{lesson.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="brand">
            <LessonIcon type={lesson.type} className="size-3.5" /> {l.types[lesson.type]}
          </Badge>
          <Badge>
            <Clock className="size-3.5" aria-hidden /> {fmt(l.minutes, { n: lesson.estimatedMinutes })}
          </Badge>
          <Badge>
            <Sparkles className="size-3.5" aria-hidden /> {lesson.xpReward} XP
          </Badge>
          {lesson.progress.completed && lesson.progress.score !== null && (
            <Badge tone="success">
              <CheckCircle2 className="size-3.5" aria-hidden /> {fmt(p.bestScore, { n: lesson.progress.score })}
            </Badge>
          )}
        </div>
        {lesson.objective && <p className="mt-3 text-sm text-ink-soft">{lesson.objective}</p>}
        {lesson.isUnitTest && <p className="mt-2 text-sm font-medium text-ink">{fmt(l.passMark, { n: lesson.unit.passScore })}</p>}
      </header>

      {hasSlides && (
        <div role="tablist" aria-label={l.slides.learnTab} className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-surface-muted p-1 text-sm sm:inline-grid sm:w-auto">
          {(['slides', 'practice'] as const).map((k, i) => {
            const on = view === k || (view === 'page' && k === 'slides');
            return (
              <button
                key={k}
                role="tab"
                aria-selected={on}
                onClick={() => setView(k)}
                className={cn('flex items-center justify-center gap-2 rounded-xl px-4 py-2 font-semibold transition-colors', on ? 'bg-surface-solid text-ink shadow-sm' : 'text-ink-soft hover:text-ink')}
              >
                <span className={cn('grid size-5 place-items-center rounded-full text-[11px]', on ? 'bg-brand-gradient text-white' : 'bg-line text-ink-soft')}>{i + 1}</span>
                {k === 'slides' ? l.slides.learnTab : fmt(l.slides.practiceTab, { n: lesson.exercises.length })}
              </button>
            );
          })}
        </div>
      )}

      {hasSlides && view === 'slides' && (
        <div className="mt-6">
          <LessonSlides
            blocks={lesson.blocks}
            exerciseCount={lesson.exercises.length}
            onPractice={() => {
              setView('practice');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPageView={() => setView('page')}
          />
        </div>
      )}

      {!!lesson.blocks.length && (!hasSlides || view === 'page') && (
        <div className="mt-8 space-y-5">
          {hasSlides && (
            <button type="button" onClick={() => setView('slides')} className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline">
              <GalleryHorizontal className="size-3.5" aria-hidden /> {l.slides.slidesView}
            </button>
          )}
          {lesson.blocks.map((b, i) => (
            <LessonBlockView key={i} block={b} />
          ))}
        </div>
      )}

      {showPractice && !!lesson.exercises.length && (
        <section className="mt-10" aria-labelledby="exercises-title">
          <h2 id="exercises-title" className="font-display text-xl font-bold">
            {p.exercises}
          </h2>
          <div className="mt-4 space-y-5">
            {lesson.exercises.map((ex) => (
              <ExerciseCard
                key={ex.id}
                lessonId={lesson.id}
                exercise={ex}
                onChecked={() => setAttempted((s) => new Set(s).add(ex.id))}
              />
            ))}
          </div>
        </section>
      )}

      {showPractice && (
      <div className="mt-10 border-t border-line pt-6">
        <Button size="lg" onClick={finish} loading={pending} disabled={!allAttempted} icon={<Check className="size-4" />} className="w-full sm:w-auto">
          {lesson.isUnitTest ? p.finishTest : p.finish}
        </Button>
        {!allAttempted && <p className="mt-2 text-sm text-ink-faint">{p.finishHint}</p>}
        <ErrorNote code={error} />
      </div>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ */

type Answers = Record<string, string | null>;

export function isAnswered(q: ClientQuestion, v: string | null | undefined) {
  if (v == null || !v.trim()) return false;
  if (q.type === 'ORDERING') return v.split(' ').length === (q.tokens?.length ?? 0);
  return true;
}

function ExerciseCard({ lessonId, exercise, onChecked }: { lessonId: string; exercise: LessonExerciseView; onChecked: () => void }) {
  const { t, locale } = useI18n();
  const p = t.learning.player;
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const startedAt = useRef<number>(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const set = (qid: string, v: string | null) => setAnswers((a) => ({ ...a, [qid]: v }));
  const ready = exercise.questions.every((q) => isAnswered(q, answers[q.id]));
  const byId = new Map(result?.items.map((i) => [i.questionId, i]));

  const check = () =>
    startTransition(async () => {
      setError(undefined);
      const res = await submitExerciseAction(lessonId, exercise.id, {
        answers: exercise.questions.map((q) => ({ questionId: q.id, value: toApiValue(q, answers[q.id] ?? null) })),
        durationSec: Math.min(7200, Math.round((Date.now() - startedAt.current) / 1000)),
      });
      if (res.ok) {
        setResult(res.data);
        onChecked();
      } else setError(res.error);
    });

  const retry = () => {
    setResult(null);
    setAnswers({});
    startedAt.current = Date.now();
  };

  return (
    <Card data-testid="exercise">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold">{exercise.title}</h3>
          {exercise.instructions && <p className="mt-1 text-sm text-ink-soft">{exercise.instructions}</p>}
        </div>
        {result ? (
          <Badge tone={result.scorePct >= 70 ? 'success' : 'warning'}>{fmt(p.yourScore, { correct: result.correct, total: result.total })}</Badge>
        ) : exercise.best ? (
          <Badge tone="success">{Math.round(exercise.best.scorePct)}%</Badge>
        ) : null}
      </header>

      <ol className="mt-5 space-y-6">
        {exercise.questions.map((q, i) => {
          const item = byId.get(q.id);
          return (
            <li key={q.id} data-testid="question" data-qid={q.id} data-type={q.type}>
              <div className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-semibold text-ink-soft">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <QuestionInput q={q} value={answers[q.id] ?? null} onChange={(v) => set(q.id, v)} disabled={!!result || pending} correct={item?.correct} />
                  {item && (
                    <div className={cn('mt-2 rounded-lg px-3 py-2 text-sm', item.correct ? 'bg-success/10' : 'bg-danger/10')}>
                      <p className={cn('flex items-center gap-1.5 font-semibold', item.correct ? 'text-success' : 'text-danger')}>
                        {item.correct ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden />}
                        {item.correct ? '✓' : item.expected ? fmt(p.correctAnswer, { answer: tfngLabel(item.expected, p.tfng) }) : '✗'}
                      </p>
                      {item.explanation && <p className="mt-1 text-ink-soft">{pick(item.explanation, locale)}</p>}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex flex-wrap gap-2">
        {result ? (
          <Button variant="secondary" icon={<RotateCcw className="size-4" />} onClick={retry}>
            {p.tryAgain}
          </Button>
        ) : (
          <Button onClick={check} loading={pending} disabled={!ready}>
            {p.check}
          </Button>
        )}
      </div>
      <ErrorNote code={error} />
    </Card>
  );
}

/** ORDERING answers are kept as token indexes in the UI and sent as the sentence. */
export function toApiValue(q: ClientQuestion, v: string | null) {
  if (q.type !== 'ORDERING' || !v) return v;
  return v
    .split(' ')
    .map((i) => q.tokens?.[Number(i)] ?? '')
    .join(' ');
}

export function tfngLabel(text: string, map: Record<string, string>) {
  return map[text] ?? text;
}

export function QuestionInput({
  q,
  value,
  onChange,
  disabled,
  correct,
}: {
  q: ClientQuestion;
  value: string | null;
  onChange: (v: string | null) => void;
  disabled: boolean;
  correct?: boolean;
}) {
  const { t } = useI18n();
  const p = t.learning.player;

  if (q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE_NOT_GIVEN') {
    return (
      <fieldset>
        <legend className="whitespace-pre-line text-[15px] font-medium text-ink">{q.prompt}</legend>
        <div className={cn('mt-3 grid gap-2', q.type === 'TRUE_FALSE_NOT_GIVEN' ? 'grid-cols-3' : 'sm:grid-cols-2')}>
          {q.options?.map((o) => {
            const selected = value === o.id;
            return (
              <button
                key={o.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onChange(o.id)}
                className={cn(
                  'rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-default',
                  selected
                    ? correct === undefined
                      ? 'border-brand bg-brand/10 text-ink'
                      : correct
                        ? 'border-success bg-success/10 text-ink'
                        : 'border-danger bg-danger/10 text-ink'
                    : 'border-line bg-surface hover:border-brand/50',
                  q.type === 'TRUE_FALSE_NOT_GIVEN' && 'text-center',
                )}
              >
                {q.type === 'TRUE_FALSE_NOT_GIVEN' ? tfngLabel(o.text, p.tfng) : o.text}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (q.type === 'GAP_FILL') {
    const parts = q.prompt.split(/_{3,}/);
    const input = (
      <input
        type="text"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label={p.typeHere}
        placeholder="…"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className={cn(
          'mx-1 inline-block w-36 rounded-lg border bg-surface px-2.5 py-1 text-sm font-medium outline-none focus:border-brand',
          correct === undefined ? 'border-line-strong' : correct ? 'border-success' : 'border-danger',
        )}
      />
    );
    return (
      <p className="text-[15px] leading-9 text-ink">
        {parts.length > 1 ? (
          <>
            {parts[0]}
            {input}
            {parts.slice(1).join('___')}
          </>
        ) : (
          <>
            <span className="block">{q.prompt}</span>
            {input}
          </>
        )}
      </p>
    );
  }

  if (q.type === 'ORDERING') {
    const tokens = q.tokens ?? [];
    const chosen = value ? value.split(' ').map(Number) : [];
    const words = chosen.map((i) => tokens[i]);
    return (
      <div>
        <p className="text-[15px] font-medium text-ink">{q.prompt}</p>
        <div
          className={cn(
            'mt-3 flex min-h-12 flex-wrap items-center gap-1.5 rounded-xl border border-dashed px-3 py-2',
            correct === undefined ? 'border-line-strong' : correct ? 'border-success bg-success/5' : 'border-danger bg-danger/5',
          )}
          aria-live="polite"
        >
          {words.length ? words.join(' ') : <span className="text-sm text-ink-faint">…</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tokens.map((tok, i) => (
            <button
              key={i}
              type="button"
              disabled={disabled || chosen.includes(i)}
              onClick={() => onChange([...chosen, i].join(' '))}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium transition-colors hover:border-brand/50 disabled:opacity-35"
            >
              {tok}
            </button>
          ))}
          {!!chosen.length && !disabled && (
            <Button variant="ghost" size="sm" icon={<X className="size-4" />} onClick={() => onChange(null)}>
              {p.reset}
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (q.type === 'OPEN_WRITING') {
    const n = countWords(value ?? '');
    const min = q.minWords ?? 30;
    return (
      <div>
        <p className="whitespace-pre-line text-[15px] font-medium text-ink">{q.prompt}</p>
        <textarea
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          rows={7}
          aria-label={q.prompt}
          placeholder={p.typeHere}
          className="mt-3 w-full rounded-xl border border-line-strong bg-surface px-3.5 py-3 text-[15px] leading-relaxed outline-none focus:border-brand"
        />
        <p className={cn('mt-1 text-xs tabular-nums', n >= min ? 'text-success' : 'text-ink-faint')}>
          {fmt(p.words, { n })} · {fmt(p.minWords, { n: min })}
        </p>
      </div>
    );
  }

  // SPEAKING_RESPONSE: practised aloud (AI speaking assessment comes in a later stage).
  return (
    <div>
      <p className="whitespace-pre-line text-[15px] font-medium text-ink">{q.prompt}</p>
      <Button
        variant={value === 'done' ? 'primary' : 'secondary'}
        size="sm"
        className="mt-3"
        disabled={disabled}
        aria-pressed={value === 'done'}
        icon={value === 'done' ? <Check className="size-4" /> : <Mic className="size-4" />}
        onClick={() => onChange(value === 'done' ? null : 'done')}
      >
        {p.markDone}
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ResultPanel({ lesson, result, onRetry }: { lesson: LessonView; result: CompleteLessonResult; onRetry: () => void }) {
  const { t } = useI18n();
  const p = t.learning.player;
  const failed = lesson.isUnitTest && !result.passed;
  const title = failed ? p.testFailedTitle : lesson.isUnitTest ? p.testPassedTitle : p.completedTitle;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="pt-6 sm:pt-12" data-testid="lesson-result">
      <Card className="text-center">
        <div className={cn('mx-auto grid size-16 place-items-center rounded-2xl', failed ? 'bg-warning/15 text-warning' : 'bg-success/12 text-success')}>
          {failed ? <RotateCcw className="size-8" aria-hidden /> : <PartyPopper className="size-8" aria-hidden />}
        </div>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-ink-soft">{lesson.title}</p>

        <div className="mx-auto mt-6 max-w-xs">
          <p className="font-display text-4xl font-bold tabular-nums">{fmt(p.scoreLabel, { n: Math.round(result.score) })}</p>
          <ProgressBar value={result.score} className="mt-3" label={fmt(p.scoreLabel, { n: Math.round(result.score) })} />
        </div>

        {failed && result.passScore !== null && (
          <p className="mx-auto mt-4 max-w-md text-sm text-ink-soft">{fmt(p.testFailedText, { score: Math.round(result.score), pass: result.passScore })}</p>
        )}
        {result.xpAwarded > 0 && (
          <p className="mt-4">
            <Badge tone="brand" className="text-sm">
              <Sparkles className="size-4" aria-hidden /> {fmt(p.xpEarned, { n: result.xpAwarded })}
            </Badge>
          </p>
        )}
        {lesson.isUnitTest && result.unitPassed && result.nextLessonId && <p className="mt-3 text-sm font-medium text-success">{p.unitOpened}</p>}
        {result.achievements?.length > 0 && (
          <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-warning/40 bg-warning/5 px-4 py-3" data-testid="new-badges">
            <p className="text-sm font-semibold text-ink">{t.gamification.newBadge}</p>
            <ul className="mt-2 flex flex-wrap justify-center gap-2">
              {result.achievements.map((k) => (
                <li key={k}>
                  <Badge tone="warning">
                    <Trophy className="size-3.5" aria-hidden /> {t.gamification.achievements[k as keyof typeof t.gamification.achievements]?.title ?? k}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          {failed ? (
            <Button icon={<RotateCcw className="size-4" />} onClick={onRetry}>
              {p.tryAgain}
            </Button>
          ) : (
            result.nextLessonId && (
              <LinkButton href={`/lesson/${result.nextLessonId}`} icon={<ArrowRight className="size-4" />}>
                {p.next}
              </LinkButton>
            )
          )}
          <LinkButton href="/learning" variant="secondary">
            {p.toPath}
          </LinkButton>
        </div>
      </Card>
    </motion.div>
  );
}
