/**
 * Pure streak calculation, shared so web, mobile and API agree on the rules.
 * A day counts when the student reached at least `minMinutes` of real study time.
 * `days` are ISO dates (YYYY-MM-DD) in the student's timezone.
 */
export function computeStreak(
  days: Array<{ date: string; minutes: number }>,
  today: string,
  minMinutes = 1,
  /** Days covered by a streak freeze: they keep the streak alive but do not add to it. */
  frozenDates: string[] = [],
): { current: number; longest: number; studiedToday: boolean } {
  const active = new Set(days.filter((d) => d.minutes >= minMinutes).map((d) => d.date));
  const frozen = new Set(frozenDates.filter((d) => !active.has(d)));
  const studiedToday = active.has(today);

  // Current streak: count back from today (or yesterday if today not studied yet).
  let current = 0;
  let cursor = studiedToday ? today : addDays(today, -1);
  while (active.has(cursor) || frozen.has(cursor)) {
    if (active.has(cursor)) current++;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all provided days (frozen days bridge gaps).
  const sorted = [...new Set([...active, ...frozen])].sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    const add = active.has(d) ? 1 : 0;
    run = prev !== null && addDays(prev, 1) === d ? run + add : add;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest: Math.max(longest, current), studiedToday };
}

export function addDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

/** YYYY-MM-DD for a Date in a given IANA timezone. */
export function toLocalIsoDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
