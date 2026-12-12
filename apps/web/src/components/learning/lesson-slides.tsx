'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpenCheck, Rows3, PartyPopper, Volume2 } from 'lucide-react';
import type { LessonBlock } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { LessonBlockView, pick } from './lesson-blocks';
import { speakLines, stopSpeaking, useSpeechSupported } from './speech';

type Word = Extract<LessonBlock, { type: 'vocab' }>['words'][number];
type GrammarBlock = Extract<LessonBlock, { type: 'grammar' }>;
type Slide = { kind: 'block'; block: LessonBlock } | { kind: 'word'; word: Word; n: number; total: number } | { kind: 'mistakes'; block: GrammarBlock } | { kind: 'end' };

/** Each block becomes a slide; vocabulary is one word per slide; grammar mistakes get their own slide. */
export function toSlides(blocks: LessonBlock[]): Slide[] {
  const out: Slide[] = [];
  for (const b of blocks) {
    if (b.type === 'vocab') b.words.forEach((word, i) => out.push({ kind: 'word', word, n: i + 1, total: b.words.length }));
    else if (b.type === 'grammar') {
      out.push({ kind: 'block', block: { ...b, mistakes: [] } });
      if (b.mistakes?.length) out.push({ kind: 'mistakes', block: b });
    } else out.push({ kind: 'block', block: b });
  }
  return [...out, { kind: 'end' }];
}

function WordSlide({ word, n, total }: { word: Word; n: number; total: number }) {
  const { t, locale } = useI18n();
  const supported = useSpeechSupported();
  return (
    <div className="flex min-h-[19rem] flex-col items-center justify-center text-center" data-testid="word-slide">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">{fmt(t.learning.slides.word, { n, total })}</p>
      <p className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">{word.en}</p>
      {word.ipa && <p className="mt-2 text-base text-ink-faint">{word.ipa}</p>}
      {supported && (
        <button
          type="button"
          onClick={() => speakLines([{ text: word.en }, { text: word.example }], { rate: 0.85 })}
          aria-label={`${t.learning.player.pronounce}: ${word.en}`}
          className="mt-4 grid size-14 place-items-center rounded-full bg-brand-gradient text-white shadow-lg shadow-brand/30 transition-transform hover:scale-105 active:scale-95"
        >
          <Volume2 className="size-6" aria-hidden />
        </button>
      )}
      <p className="mt-5 rounded-full bg-brand/10 px-4 py-1.5 text-lg font-semibold text-brand-ink">{locale === 'ru' ? word.ru : locale === 'uz' ? word.uz : `${word.uz} · ${word.ru}`}</p>
      <p className="mt-4 max-w-md text-base italic text-ink-soft">“{word.example}”</p>
    </div>
  );
}

function MistakesSlide({ block }: { block: GrammarBlock }) {
  const { t, locale } = useI18n();
  return (
    <div className="min-h-[19rem]">
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <AlertTriangle className="size-5 text-warning" aria-hidden /> {t.learning.player.mistakes}
      </h2>
      <ul className="mt-4 space-y-3">
        {block.mistakes!.map((m) => (
          <li key={m.wrong} className="rounded-2xl border border-line bg-surface-solid/60 px-4 py-3">
            <p className="text-base">
              <span className="text-danger line-through">{m.wrong}</span> <span className="text-ink-faint">→</span> <span className="font-semibold text-success">{m.right}</span>
            </p>
            <p className="mt-1 text-sm text-ink-soft">{pick(m.why, locale)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LessonSlides({ blocks, exerciseCount, onPractice, onPageView }: { blocks: LessonBlock[]; exerciseCount: number; onPractice: () => void; onPageView: () => void }) {
  const { t } = useI18n();
  const s = t.learning.slides;
  const [slides] = useState(() => toSlides(blocks));
  const [[index, dir], setState] = useState<[number, number]>([0, 1]);
  const touchX = useRef<number | null>(null);
  const last = slides.length - 1;

  const go = useCallback(
    (to: number) => {
      stopSpeaking();
      setState(([i]) => {
        const next = Math.max(0, Math.min(last, to));
        return [next, next >= i ? 1 : -1];
      });
    },
    [last],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  const slide = slides[index]!;
  return (
    <section aria-roledescription="carousel" aria-label={s.learnTab} data-testid="slides">
      <div className="flex items-center gap-3">
        <div className="flex h-2 flex-1 gap-1" aria-hidden>
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              onClick={() => go(i)}
              className={cn('h-full flex-1 rounded-full transition-colors', i <= index ? 'bg-brand-gradient' : 'bg-surface-muted')}
            />
          ))}
        </div>
        <span className="text-xs font-semibold tabular-nums text-ink-soft" data-testid="slide-counter">
          {fmt(s.counter, { n: index + 1, total: slides.length })}
        </span>
      </div>

      <div
        data-testid="slide-stage"
        className="glass relative mt-4 overflow-hidden rounded-3xl border border-line p-5 shadow-xl shadow-brand/5 sm:p-8"
        onTouchStart={(e) => (touchX.current = e.touches[0]!.clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0]!.clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={index}
            custom={dir}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -40 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            role="group"
            aria-roledescription="slide"
            aria-label={fmt(s.counter, { n: index + 1, total: slides.length })}
          >
            {slide.kind === 'word' && <WordSlide word={slide.word} n={slide.n} total={slide.total} />}
            {slide.kind === 'mistakes' && <MistakesSlide block={slide.block} />}
            {slide.kind === 'block' && (
              <div className="min-h-[19rem] [&>p]:text-lg">
                <LessonBlockView block={slide.block} />
              </div>
            )}
            {slide.kind === 'end' && (
              <div className="flex min-h-[19rem] flex-col items-center justify-center text-center">
                <div className="grid size-16 place-items-center rounded-full bg-success/15 text-success">
                  <PartyPopper className="size-8" aria-hidden />
                </div>
                <h2 className="mt-4 font-display text-2xl font-bold">{s.ready}</h2>
                <p className="mt-2 text-ink-soft">{exerciseCount ? fmt(s.readyText, { n: exerciseCount }) : s.readyNoEx}</p>
                <Button size="lg" className="mt-6" onClick={onPractice} icon={<BookOpenCheck className="size-5" aria-hidden />}>
                  {exerciseCount ? s.toPractice : s.toFinish}
                </Button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <Button variant="secondary" onClick={() => go(index - 1)} disabled={index === 0} icon={<ArrowLeft className="size-4" aria-hidden />}>
          {s.prev}
        </Button>
        <button type="button" onClick={onPageView} className="hidden items-center gap-1.5 text-xs font-medium text-ink-faint hover:text-ink sm:inline-flex">
          <Rows3 className="size-3.5" aria-hidden /> {s.pageView}
        </button>
        {index < last ? (
          <Button onClick={() => go(index + 1)} icon={<ArrowRight className="size-4" aria-hidden />} className="flex-row-reverse">
            {s.next}
          </Button>
        ) : (
          <Button onClick={onPractice}>{exerciseCount ? s.toPractice : s.toFinish}</Button>
        )}
      </div>
      <p className="mt-3 hidden text-center text-xs text-ink-faint sm:block">{s.hint}</p>
    </section>
  );
}
