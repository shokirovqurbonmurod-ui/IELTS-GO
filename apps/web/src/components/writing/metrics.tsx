'use client';

import type { WritingMetrics } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';

export function WritingMetricsRow({ m }: { m: WritingMetrics }) {
  const { t } = useI18n();
  const s = t.writing.metrics;
  const items: [string, string | number, boolean?][] = [
    [s.words, m.words],
    [s.sentences, m.sentences],
    [s.paragraphs, m.paragraphs],
    [s.sentence, m.avgSentence],
    [s.variety, `${Math.round(m.variety * 100)}%`],
    [s.linkers, m.linkers, m.linkers >= 3],
  ];
  return (
    <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6" data-testid="writing-metrics">
      {items.map(([k, v, good]) => (
        <div key={k} className="rounded-2xl border border-line bg-surface/60 px-3 py-2 text-center">
          <dd className={cn('font-display text-xl font-bold tabular-nums', good && 'text-success')}>{v}</dd>
          <dt className="text-[11px] leading-tight text-ink-soft">{k}</dt>
        </div>
      ))}
    </dl>
  );
}
