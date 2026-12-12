'use client';

import { useState, useTransition } from 'react';
import { Bookmark, BookmarkCheck, Volume2 } from 'lucide-react';
import type { VocabWord } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/misc';
import { speakLines, useSpeechSupported } from '@/components/learning/speech';
import { saveWordAction } from '@/app/(student)/vocabulary/actions';

const STATUS_TONE = { NEW: 'neutral', LEARNING: 'warning', REVIEW: 'brand', MASTERED: 'success' } as const;

function WordCard({ w }: { w: VocabWord }) {
  const { t, locale } = useI18n();
  const v = t.study.vocab;
  const speech = useSpeechSupported();
  const [saved, setSaved] = useState(w.saved);
  const [pending, start] = useTransition();
  const tr = locale === 'ru' ? w.ru : locale === 'uz' ? w.uz : [w.uz, w.ru].filter(Boolean).join(' · ');
  return (
    <li className="glass flex flex-col rounded-2xl border border-line p-4" data-testid="word" data-lemma={w.lemma}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold leading-tight">{w.lemma}</p>
          <p className="text-xs text-ink-faint">
            {w.ipa} {w.ipa && '·'} {w.pos.toLowerCase().replace('_', ' ')}
          </p>
        </div>
        {speech && (
          <button type="button" onClick={() => speakLines([{ text: w.lemma }], { rate: 0.85 })} aria-label={`${v.listen}: ${w.lemma}`} className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-surface-muted hover:text-brand">
            <Volume2 className="size-4" aria-hidden />
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          aria-pressed={saved}
          aria-label={saved ? v.unsave : v.save}
          onClick={() => start(async () => { const r = await saveWordAction(w.id); if (r.ok) setSaved(r.saved); })}
          className={cn('grid size-8 place-items-center rounded-lg hover:bg-surface-muted', saved ? 'text-brand' : 'text-ink-soft')}
        >
          {saved ? <BookmarkCheck className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
        </button>
      </div>
      {tr && <p className="mt-2 text-sm font-medium text-brand-ink">{tr}</p>}
      {w.example && <p className="mt-1 text-sm italic text-ink-soft">{w.example}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3 text-xs">
        {w.level && <Badge>{w.level}</Badge>}
        <Badge tone={w.status ? STATUS_TONE[w.status] : 'neutral'}>{w.status ? v.status[w.status] : v.notStarted}</Badge>
        {w.unit && <span className="truncate text-ink-faint">{fmt(v.unit, { course: w.unit.course, n: w.unit.number })}</span>}
      </div>
    </li>
  );
}

export function WordList({ words }: { words: VocabWord[] }) {
  const { t } = useI18n();
  if (!words.length) return <p className="mt-10 text-center text-sm text-ink-faint">{t.study.vocab.empty}</p>;
  return (
    <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {words.map((w) => (
        <WordCard key={w.id} w={w} />
      ))}
    </ul>
  );
}
