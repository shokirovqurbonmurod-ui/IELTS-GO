'use client';

import { useState, useTransition } from 'react';
import { Plus } from 'lucide-react';
import { CEFR_LEVELS, type CefrLevel, type ClubView } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { Field } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { saveClubAction } from '@/app/(student)/community/actions';

/** datetime-local works in Tashkent wall time (UTC+5, no DST). */
const toWall = (iso: string) => new Date(Date.parse(iso) + 5 * 3600_000).toISOString().slice(0, 16);
const fromWall = (v: string) => new Date(`${v}:00+05:00`).toISOString();
const select = 'h-11 w-full rounded-xl border border-line-strong bg-surface-solid/70 px-3 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring';

export function ClubForm({ club, onDone }: { club?: ClubView; onDone: () => void }) {
  const { t } = useI18n();
  const c = t.community.clubs;
  const [title, setTitle] = useState(club?.title ?? '');
  const [topic, setTopic] = useState(club?.topic ?? '');
  const [description, setDescription] = useState(club?.description ?? '');
  const [level, setLevel] = useState<CefrLevel | ''>(club?.level ?? '');
  const [prompts, setPrompts] = useState(club?.prompts.join('\n') ?? '');
  const [startsAt, setStartsAt] = useState(club ? toWall(club.startsAt) : '');
  const [durationMin, setDuration] = useState(club?.durationMin ?? 60);
  const [capacity, setCapacity] = useState(club?.capacity ?? 12);
  const [meetingUrl, setUrl] = useState(club?.meetingUrl ?? '');
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      setError(undefined);
      if (!startsAt) return setError('club.startsAt');
      const r = await saveClubAction(club?.id ?? null, {
        title,
        topic,
        description: description || null,
        level: level || null,
        prompts: prompts.split('\n').map((p) => p.trim()).filter((p) => p.length >= 3),
        startsAt: fromWall(startsAt),
        durationMin,
        capacity,
        meetingUrl,
      });
      if (r.ok) onDone();
      else setError(r.error);
    });

  return (
    <form
      className="glass space-y-4 rounded-3xl border border-brand/40 p-5"
      data-testid="club-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h3 className="font-display text-lg font-semibold">{club ? c.editTitle : c.newTitle}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={c.fTitle} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required name="title" />
        <Field label={c.fTopic} value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} required name="topic" />
      </div>
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{c.fDescription}</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={2} className={`${select} h-auto py-2`} />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{c.fPrompts}</span>
        <textarea value={prompts} onChange={(e) => setPrompts(e.target.value)} rows={3} placeholder={c.fPromptsHint} className={`${select} h-auto py-2`} name="prompts" />
      </label>
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Field label={c.fStartsAt} type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required name="startsAt" hint={c.tashkentTime} />
        </div>
        <Field label={c.fDuration} type="number" min={15} max={180} step={5} value={durationMin} onChange={(e) => setDuration(Number(e.target.value))} />
        <Field label={c.fCapacity} type="number" min={2} max={50} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} name="capacity" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1.5 text-sm font-medium">
          <span>{c.fLevel}</span>
          <select value={level} onChange={(e) => setLevel(e.target.value as CefrLevel | '')} className={select}>
            <option value="">{c.anyLevel}</option>
            {CEFR_LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <div className="sm:col-span-2">
          <Field label={c.fLink} type="url" value={meetingUrl} onChange={(e) => setUrl(e.target.value)} placeholder="https://meet.google.com/…" required name="meetingUrl" hint={c.linkHint} />
        </div>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" loading={pending} icon={club ? undefined : <Plus className="size-4" aria-hidden />} data-testid="club-save">
          {club ? c.save : c.create}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          {c.close}
        </Button>
      </div>
    </form>
  );
}

export function NewClub() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (open) return <ClubForm onDone={() => setOpen(false)} />;
  return (
    <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setOpen(true)} data-testid="club-new">
      {t.community.clubs.new}
    </Button>
  );
}
