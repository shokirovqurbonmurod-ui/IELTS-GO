'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { PartyPopper, Sparkles, Volume2 } from 'lucide-react';
import { REVIEW_GRADES, type ReviewGrade, type ReviewQueue } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Button, LinkButton } from '@/components/ui/button';
import { Badge } from '@/components/ui/misc';
import { speakLines, useSpeechSupported } from '@/components/learning/speech';
import { reviewWordAction } from '@/app/(student)/vocabulary/actions';

const GRADE_STYLE: Record<ReviewGrade, string> = {
  again: 'border-danger/40 text-danger hover:bg-danger/10',
  hard: 'border-warning/50 text-warning hover:bg-warning/10',
  good: 'border-brand/40 text-brand hover:bg-brand/10',
  easy: 'border-success/40 text-success hover:bg-success/10',
};

export function Flashcards({ initial }: { initial: ReviewQueue }) {
  const { t, locale } = useI18n();
  const v = t.study.vocab;
  const router = useRouter();
  const speech = useSpeechSupported();
  const [cards, setCards] = useState(initial.cards);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(0);
  const [xp, setXp] = useState(0);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  if (!initial.cards.length)
    return (
      <div className="glass mt-6 rounded-3xl border border-line p-8 text-center" data-testid="review-empty">
        <p className="text-ink-soft">{v.nothing}</p>
        <LinkButton href="/learning" variant="secondary" className="mt-5">
          {t.nav.learningPath}
        </LinkButton>
      </div>
    );

  if (i >= cards.length)
    return (
      <div className="glass mt-6 rounded-3xl border border-line p-8 text-center" data-testid="review-done">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-success/15 text-success">
          <PartyPopper className="size-8" aria-hidden />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold">{v.sessionDone}</h2>
        <p className="mt-1 text-ink-soft">{fmt(v.sessionText, { n: done, xp })}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={() => router.refresh()}>{v.more}</Button>
          <LinkButton href="/vocabulary" variant="secondary">
            {v.tabs.list}
          </LinkButton>
        </div>
      </div>
    );

  const c = cards[i]!;
  const tr = locale === 'ru' ? c.ru : locale === 'uz' ? c.uz : [c.uz, c.ru].filter(Boolean).join(' · ');
  const grade = (g: ReviewGrade) =>
    start(async () => {
      setError(undefined);
      const r = await reviewWordAction(c.id, g);
      if (!r.ok) return setError(r.error);
      setDone((n) => n + 1);
      setXp((n) => n + r.data.xp);
      // A forgotten card comes back at the end of this session.
      if (g === 'again') setCards((list) => [...list, c]);
      setShown(false);
      setI((n) => n + 1);
    });

  return (
    <div className="mt-6" data-testid="flashcards">
      <div className="flex items-center justify-between text-sm text-ink-soft">
        <span className="tabular-nums" data-testid="card-counter">{fmt(v.cardOf, { n: i + 1, total: cards.length })}</span>
        <span className="flex items-center gap-1"><Sparkles className="size-4 text-brand" aria-hidden /> +{xp} XP</span>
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
          data-testid="card"
        >
          {c.isNew && <Badge tone="brand">{v.newBadge}</Badge>}
          <p className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{c.lemma}</p>
          {c.ipa && <p className="mt-1 text-ink-faint">{c.ipa}</p>}
          {speech && (
            <button type="button" onClick={() => speakLines([{ text: c.lemma }], { rate: 0.85 })} aria-label={`${v.listen}: ${c.lemma}`} className="mt-3 grid size-12 place-items-center rounded-full bg-brand/10 text-brand hover:bg-brand/20">
              <Volume2 className="size-5" aria-hidden />
            </button>
          )}
          {shown ? (
            <div className="mt-5" data-testid="answer">
              <p className="text-xl font-semibold text-brand-ink">{tr}</p>
              {c.example && <p className="mt-2 italic text-ink-soft">“{c.example}”</p>}
            </div>
          ) : (
            <Button className="mt-6" variant="secondary" onClick={() => setShown(true)}>
              {v.show}
            </Button>
          )}
        </motion.div>
      </AnimatePresence>
      {shown && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={v.tabs.review}>
          {REVIEW_GRADES.map((g) => (
            <button
              key={g}
              type="button"
              disabled={pending}
              onClick={() => grade(g)}
              className={cn('flex flex-col items-center rounded-2xl border bg-surface-solid/60 px-3 py-3 font-semibold transition-colors disabled:opacity-50', GRADE_STYLE[g])}
            >
              {v.grades[g]}
              <span className="text-xs font-normal text-ink-faint">{v.gradeHint[g]}</span>
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{(t.errors as Record<string, string>)[error] ?? t.errors.unknown}</p>}
    </div>
  );
}
