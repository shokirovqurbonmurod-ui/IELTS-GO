import type { DashboardResponse } from '@ea/shared';

/** Accessible bar chart of study minutes for the last 7 days (pure SVG/CSS, no chart lib). */
export function WeeklyChart({ data, locale, goal, label }: { data: DashboardResponse['weekly']; locale: string; goal: number; label: string }) {
  const max = Math.max(goal, ...data.map((d) => d.minutes), 1);
  const dayFmt = new Intl.DateTimeFormat(locale === 'uz' ? 'uz-Latn' : locale, { weekday: 'short', timeZone: 'UTC' });
  const goalPct = (goal / max) * 100;

  return (
    <figure>
      <div className="relative flex h-44 items-end gap-2 sm:gap-3" role="list" aria-label={label}>
        <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line-strong" style={{ bottom: `${goalPct}%` }} aria-hidden>
          <span className="absolute -top-5 right-0 text-[10px] font-medium text-ink-faint">{goal}′</span>
        </div>
        {data.map((d, i) => {
          const h = (d.minutes / max) * 100;
          const isToday = i === data.length - 1;
          const day = dayFmt.format(new Date(`${d.date}T00:00:00Z`));
          return (
            <div key={d.date} role="listitem" className="group flex h-full flex-1 flex-col items-center justify-end gap-2" aria-label={`${day}: ${d.minutes} min`}>
              <span className="text-[11px] font-semibold text-ink-soft opacity-0 transition-opacity group-hover:opacity-100">{d.minutes}</span>
              <div
                className={`w-full max-w-10 rounded-lg transition-all duration-700 ${d.minutes >= goal ? 'bg-brand-gradient' : 'bg-brand/35'} ${isToday ? 'ring-2 ring-brand/40 ring-offset-2 ring-offset-transparent' : ''}`}
                style={{ height: `${Math.max(h, d.minutes > 0 ? 4 : 2)}%`, opacity: d.minutes > 0 ? 1 : 0.35 }}
              />
              <span className={`text-[11px] capitalize ${isToday ? 'font-semibold text-ink' : 'text-ink-faint'}`}>{day}</span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
