import { CalendarClock } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { fmt } from '@/i18n/format';

/** "Du, Cho, Ju · 18:30 · 90 daq" */
export function scheduleText(t: Dictionary, days: number[], time: string | null, duration: number) {
  const d = t.classes.days as Record<string, string>;
  if (!days.length && !time) return t.classes.noSchedule;
  return [days.map((n) => d[`d${n}`]).join(', '), time, fmt(t.classes.minutes, { n: duration })].filter(Boolean).join(' · ');
}

export function Schedule({ t, days, time, duration }: { t: Dictionary; days: number[]; time: string | null; duration: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
      <CalendarClock className="size-4" aria-hidden /> {scheduleText(t, days, time, duration)}
    </span>
  );
}
