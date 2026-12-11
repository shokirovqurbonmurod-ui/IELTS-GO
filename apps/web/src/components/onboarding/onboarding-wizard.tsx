'use client';

import { useState, useTransition } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Briefcase, Check, Globe2, GraduationCap, MessageCircle, ScrollText } from 'lucide-react';
import {
  CEFR_LEVELS,
  DAILY_GOAL_OPTIONS,
  DAILY_WORDS_MAX,
  DAILY_WORDS_MIN,
  IELTS_TARGET_BANDS,
  LEARNING_GOALS,
  type CefrLevel,
  type LearningGoal,
} from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { saveOnboardingAction } from '@/app/(focus)/actions';

const GOAL_ICONS: Record<LearningGoal, typeof Globe2> = {
  IELTS: GraduationCap,
  GENERAL: MessageCircle,
  CEFR_EXAM: ScrollText,
  CAMBRIDGE: Globe2,
  STUDY_WORK: Briefcase,
};

interface Initial {
  goal?: LearningGoal;
  targetLevel?: CefrLevel;
  targetIeltsBand: number;
  dailyWordGoal: number;
  dailyGoalMinutes: number;
}

const STEPS = 3;

/** Three short steps: goal → target → daily plan. Saved in one request at the end. */
export function OnboardingWizard({ initial }: { initial: Initial }) {
  const { t } = useI18n();
  const o = t.onboarding;
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<LearningGoal | undefined>(initial.goal);
  const [target, setTarget] = useState<CefrLevel | undefined>(initial.targetLevel);
  const [band, setBand] = useState(initial.targetIeltsBand);
  const [words, setWords] = useState(Math.min(DAILY_WORDS_MAX, Math.max(DAILY_WORDS_MIN, initial.dailyWordGoal)));
  const [minutes, setMinutes] = useState(initial.dailyGoalMinutes);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const canNext = step === 0 ? !!goal : step === 1 ? !!target : true;

  function next() {
    setError(undefined);
    if (step < STEPS - 1) return setStep(step + 1);
    startTransition(async () => {
      const res = await saveOnboardingAction({
        goal: goal!,
        targetLevel: target!,
        targetIeltsBand: goal === 'IELTS' ? band : null,
        dailyWordGoal: words,
        dailyGoalMinutes: minutes,
      });
      if (res && !res.ok) setError(res.error);
    });
  }

  return (
    <div className="pt-4 sm:pt-8">
      <div className="mb-8">
        <p className="text-sm font-semibold text-brand">{fmt(o.step, { n: step + 1, total: STEPS })}</p>
        <ProgressBar value={((step + 1) / STEPS) * 100} className="mt-3" label={fmt(o.step, { n: step + 1, total: STEPS })} />
      </div>

      <AnimatePresence mode="wait">
        <motion.section
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          aria-live="polite"
        >
          {step === 0 && (
            <>
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{o.goalTitle}</h1>
              <div role="radiogroup" aria-label={o.goalTitle} className="mt-8 grid gap-3 sm:grid-cols-2">
                {LEARNING_GOALS.map((g) => {
                  const Icon = GOAL_ICONS[g];
                  const active = goal === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setGoal(g)}
                      className={cn(
                        'glass flex items-center gap-4 rounded-2xl p-4 text-left transition-all',
                        active ? 'ring-2 ring-brand' : 'hover:-translate-y-0.5',
                        g === 'IELTS' && 'sm:col-span-2',
                      )}
                    >
                      <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl', active ? 'bg-brand-gradient text-white' : 'bg-surface-muted text-brand')}>
                        <Icon className="size-6" />
                      </span>
                      <span className="flex-1">
                        <span className="block font-semibold">{o.goals[g].title}</span>
                        <span className="block text-sm text-ink-soft">{o.goals[g].text}</span>
                      </span>
                      {active && <Check className="size-5 text-brand" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{o.targetTitle}</h1>
              <div role="radiogroup" aria-label={o.targetTitle} className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {CEFR_LEVELS.map((l) => {
                  const active = target === l;
                  return (
                    <button
                      key={l}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setTarget(l)}
                      className={cn(
                        'rounded-2xl p-4 text-center transition-transform',
                        active ? 'bg-brand-gradient text-white shadow-[0_12px_30px_-12px_var(--brand)]' : 'glass hover:-translate-y-0.5',
                      )}
                    >
                      <span className="block font-display text-2xl font-extrabold">{l}</span>
                      <span className={cn('mt-1 block text-xs', active ? 'text-white/85' : 'text-ink-soft')}>{o.cefr[l]}</span>
                    </button>
                  );
                })}
              </div>
              {goal === 'IELTS' && (
                <div className="mt-10">
                  <h2 className="font-display text-xl font-bold">{o.bandTitle}</h2>
                  <p className="mt-1 text-sm text-ink-soft">{o.bandHint}</p>
                  <div role="radiogroup" aria-label={o.bandTitle} className="mt-4 flex flex-wrap gap-2">
                    {IELTS_TARGET_BANDS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        role="radio"
                        aria-checked={band === b}
                        onClick={() => setBand(b)}
                        className={cn(
                          'h-11 min-w-14 rounded-xl px-3 font-semibold tabular-nums',
                          band === b ? 'bg-brand-gradient text-white' : 'glass hover:bg-surface-muted',
                        )}
                      >
                        {b.toFixed(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{o.paceTitle}</h1>
              <div className="glass mt-8 rounded-2xl p-6">
                <label htmlFor="words" className="flex items-baseline justify-between gap-4">
                  <span className="font-semibold">{o.wordsLabel}</span>
                  <span className="font-display text-4xl font-extrabold tabular-nums text-brand">{words}</span>
                </label>
                <input
                  id="words"
                  type="range"
                  min={DAILY_WORDS_MIN}
                  max={DAILY_WORDS_MAX}
                  step={5}
                  value={words}
                  onChange={(e) => setWords(Number(e.target.value))}
                  className="mt-4 w-full accent-[var(--brand)]"
                />
                <div className="mt-1 flex justify-between text-xs text-ink-faint">
                  <span>{DAILY_WORDS_MIN}</span>
                  <span>{DAILY_WORDS_MAX}</span>
                </div>
                <p className="mt-3 text-sm text-ink-soft">{o.wordsHint}</p>
              </div>
              <div className="glass mt-4 rounded-2xl p-6">
                <p className="font-semibold">{o.minutesLabel}</p>
                <div role="radiogroup" aria-label={o.minutesLabel} className="mt-4 flex flex-wrap gap-2">
                  {DAILY_GOAL_OPTIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={minutes === m}
                      onClick={() => setMinutes(m)}
                      className={cn(
                        'h-11 rounded-xl px-4 text-sm font-semibold',
                        minutes === m ? 'bg-brand-gradient text-white' : 'bg-surface-muted text-ink-soft hover:text-ink',
                      )}
                    >
                      {fmt(o.minutesUnit, { n: m })}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>

      {error && (
        <p role="alert" className="mt-6 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}

      <div className="mt-10 flex items-center gap-3">
        {step > 0 && (
          <Button variant="ghost" onClick={() => setStep(step - 1)} icon={<ArrowLeft className="size-4" />} disabled={pending}>
            {o.back}
          </Button>
        )}
        <Button className="ml-auto min-w-40" size="lg" onClick={next} disabled={!canNext} loading={pending}>
          {pending ? o.saving : step === STEPS - 1 ? o.finish : o.next}
          {!pending && <ArrowRight className="size-4" />}
        </Button>
      </div>
    </div>
  );
}
