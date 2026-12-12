'use client';

import { useState, useTransition } from 'react';
import { CEFR_LEVELS, type ClassDto } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { selectClass } from '@/components/admin/pager';
import { saveClassAction } from '@/app/(student)/mentor/actions';

export type ClassInitial = { name: string; level: string | null; description: string | null; meetingUrl: string | null; scheduleDays: number[]; scheduleTime: string | null; durationMin: number };
const EMPTY: ClassInitial = { name: '', level: null, description: null, meetingUrl: null, scheduleDays: [], scheduleTime: '18:00', durationMin: 90 };

/** Create or edit a group. */
export function ClassForm({ id, initial = EMPTY, onDone }: { id: string | null; initial?: ClassInitial; onDone?: (id: string) => void }) {
  const { t } = useI18n();
  const m = t.classes.mentor;
  const days = t.classes.days as Record<string, string>;
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();
  const set = <K extends keyof ClassInitial>(k: K, val: ClassInitial[K]) => setV((x) => ({ ...x, [k]: val }));

  return (
    <form
      className="space-y-3"
      data-testid="class-form"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(undefined);
          setNotice(undefined);
          const dto: ClassDto = {
            name: v.name.trim(),
            level: (v.level || null) as ClassDto['level'],
            description: v.description?.trim() || null,
            meetingUrl: v.meetingUrl?.trim() || null,
            scheduleDays: v.scheduleDays,
            scheduleTime: v.scheduleTime || null,
            durationMin: v.durationMin,
          };
          const r = await saveClassAction(id, dto);
          if (!r.ok) return setError(r.error);
          setNotice(m.saved);
          onDone?.('id' in r && typeof r.id === 'string' ? r.id : (id ?? ''));
        });
      }}
    >
      <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
        <Field label={m.name} value={v.name} onChange={(e) => set('name', e.target.value)} required minLength={2} maxLength={120} />
        <label className="space-y-1.5">
          <span className="block text-sm font-medium">{m.level}</span>
          <select value={v.level ?? ''} onChange={(e) => set('level', e.target.value || null)} className={`${selectClass} h-11 w-full`}>
            <option value="">{m.none}</option>
            {CEFR_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Field label={m.meetingUrl} hint={m.meetingHint} type="url" value={v.meetingUrl ?? ''} onChange={(e) => set('meetingUrl', e.target.value)} maxLength={300} />
      <fieldset>
        <legend className="text-sm font-medium">{m.days}</legend>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => {
            const on = v.scheduleDays.includes(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => set('scheduleDays', on ? v.scheduleDays.filter((x) => x !== d) : [...v.scheduleDays, d].sort())}
                className={cn('h-9 min-w-11 rounded-lg border px-2 text-sm font-medium', on ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft')}
              >
                {days[`d${d}`]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label={m.time} type="time" value={v.scheduleTime ?? ''} onChange={(e) => set('scheduleTime', e.target.value)} />
        <Field label={m.duration} type="number" min={15} max={300} step={5} value={String(v.durationMin)} onChange={(e) => set('durationMin', Number(e.target.value) || 90)} />
      </div>
      <Field label={m.description} value={v.description ?? ''} onChange={(e) => set('description', e.target.value)} maxLength={500} />
      {error && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">{(t.errors as Record<string, string>)[error] ?? t.errors.unknown}</p>}
      {notice && <p role="status" className="text-sm text-success">{notice}</p>}
      <Button type="submit" loading={pending} disabled={v.name.trim().length < 2}>
        {m.save}
      </Button>
    </form>
  );
}
