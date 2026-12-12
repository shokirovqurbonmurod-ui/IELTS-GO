'use client';

import { useState, useTransition } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PartyPopper, Sparkles, Volume2 } from 'lucide-react';
import { REVIEW_GRADES, type NotebookItem, type ReviewGrade } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Button, LinkButton } from '@/components/ui/button';
import { Badge } from '@/components/ui/misc';
import { speakLines, useSpeechSupported } from '@/components/learning/speech';
import { reviewEntryAction } from '@/app/(student)/notebook/actions';

const GRADE_STYLE: Record<ReviewGrade, string> = {
  again: 'border-danger/40 text-danger hover:bg-danger/10',
  hard: 'border-warning/50 text-warning hover:bg-warning/10',
  good: 'border-brand/40 text-brand hover:bg-brand/10',
  easy: 'border-success/40 text-success hover:bg-success/10',
};

export function NotebookReview({ initial }: { initial: NotebookItem[] }) {
  const { t } = useI18n();
  const n = t.notebook;
  const rv = n.rv;
  const speech = useSpeechSupported();
  const [cards, setCards] = useState(initial);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(0);
  const [xp, setXp] = useState(0);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const shell = (body: React.ReactNode) => (
    <div className="mx-auto w-full max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">{rv.title}</h1>
        <LinkButton href="/notebook" variant="ghost" size="sm">
          {rv.back}
        </LinkButton>
      </div>
      {body}
    </div>
  );

  if (!initial.length)
    return shell(
      <div className="glass mt-6 rounded-3xl border border-line p-8 text-center" data-testid="nbr-empty">
        <p className="text-ink-soft">{rv.empty}</p>
      </div>,
    );

  if (i >= cards.length)
    return shell(
      <div className="glass mt-6 rounded-3xl border border-line p-8 text-center" data-testid="nbr-done">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-success/15 text-success">
          <PartyPopper className="size-8" aria-hidden />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold">{rv.done}</h2>
        <p className="mt-1 text-ink-soft">{fmt(rv.doneText, { n: done, xp })}</p>
        <LinkButton href="/notebook" className="mt-6">
          {rv.back}
        </LinkButton>
      </div>,
    );

  const c = cards[i]!;
  const grade = (g: ReviewGrade) =>
    start(async () => {
      setError(undefined);
      const r = await reviewEntryAction(c.id, g);
      if (!r.ok) return setError(r.error);
      setDone((x) => x + 1);
      setXp((x) => x + r.data.xp);
      if (g === 'again') setCards((list) => [...list, c]);
      setShown(false);
      setI((x) => x + 1);
    });

  return shell(
    <div className="mt-6" data-testid="nbr">
      <div className="flex items-center justify-between text-sm text-ink-soft">
        <span className="tabular-nums" data-testid="nbr-counter">{fmt(rv.progress, { n: i + 1, total: cards.length })}</span>
        <span className="flex items-center gap-1">
          <Sparkles className="size-4 text-brand" aria-hidden /> +{xp} XP
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
        <div className="h-full rounded-full bg-brand-gradient transition-all" style={{ width: `${(i / cards.length) * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={`${c.id}-${i}`}
          initial={{ opacity: 0, y: 16, rotateX: -8 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.2 }}
          className="glass mt-4 flex min-h-[20rem] flex-col items-center justify-center rounded-3xl border border-line p-6 text-center shadow-xl shadow-brand/5"
          data-testid="nbr-card"
        >
          <Badge tone={c.status === 'NEW' ? 'brand' : 'neutral'}>{n.status[c.status]}</Badge>
          <p className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{c.term}</p>
          {c.tags.length > 0 && <p className="mt-1 text-xs text-ink-faint">{c.tags.map((x) => `#${x}`).join(' ')}</p>}
          {speech && (
            <button type="button" onClick={() => speakLines([{ text: c.term }], { rate: 0.85 })} aria-label={`${n.listen}: ${c.term}`} className="mt-3 grid size-12 place-items-center rounded-full bg-brand/10 text-brand hover:bg-brand/20">
              <Volume2 className="size-5" aria-hidden />
            </button>
          )}
          {shown ? (
            <div className="mt-5" data-testid="nbr-answer">
              <p className="text-xl font-semibold text-brand-ink">{c.meaning}</p>
              {c.example && <p className="mt-2 italic text-ink-soft">“{c.example}”</p>}
              {c.note && <p className="mt-1 text-sm text-ink-faint">{c.note}</p>}
            </div>
          ) : (
            <>
              <p className="mt-4 text-sm text-ink-faint">{rv.hint}</p>
              <Button className="mt-4" variant="secondary" onClick={() => setShown(true)} data-testid="nbr-show">
                {rv.show}
              </Button>
            </>
          )}
        </motion.div>
      </AnimatePresence>
      {shown && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={rv.title}>
          {REVIEW_GRADES.map((g) => (
            <button
              key={g}
              type="button"
              disabled={pending}
              onClick={() => grade(g)}
              className={cn('rounded-2xl border bg-surface-solid/60 px-3 py-3 font-semibold transition-colors disabled:opacity-50', GRADE_STYLE[g])}
              data-testid={`nbr-grade-${g}`}
            >
              {rv.grades[g]}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}
    </div>,
  );
}
