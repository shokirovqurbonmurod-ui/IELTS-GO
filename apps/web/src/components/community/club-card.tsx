'use client';

import { useState, useTransition } from 'react';
import { CalendarClock, Check, ExternalLink, LogOut, MessageCircle, Pencil, Users, X } from 'lucide-react';
import type { ClubView } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { tashkentDateTime } from '@/lib/format';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { cancelClubAction, joinClubAction, leaveClubAction } from '@/app/(student)/community/actions';
import { ClubForm } from './club-form';

export function ClubCard({ club, past }: { club: ClubView; past?: boolean }) {
  const { t } = useI18n();
  const c = t.community.clubs;
  const [error, setError] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const act = (fn: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
    startTransition(async () => {
      setError(undefined);
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  const full = club.going >= club.capacity;
  const seats = Math.min(100, (club.going / club.capacity) * 100);

  if (editing) return <ClubForm club={club} onDone={() => setEditing(false)} />;

  return (
    <article
      data-testid="club"
      data-title={club.title}
      className={cn('glass relative flex h-full flex-col overflow-hidden rounded-3xl border p-5', club.joined ? 'border-brand/50' : 'border-line', club.cancelled && 'opacity-70')}
    >
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-brand/10 blur-2xl" />
      <header className="relative flex items-start justify-between gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand">
          <MessageCircle className="size-5" aria-hidden />
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          {club.level && <Badge tone="brand">{club.level}</Badge>}
          {club.cancelled && <Badge tone="warning">{c.cancelled}</Badge>}
          {club.isHost && <Badge>{c.youHost}</Badge>}
          {club.joined && !club.cancelled && (
            <Badge tone="success">
              <Check className="size-3" aria-hidden /> {c.going}
            </Badge>
          )}
        </div>
      </header>
      <h3 className="relative mt-3 font-display text-lg font-semibold">{club.title}</h3>
      <p className="relative text-sm font-medium text-brand">{club.topic}</p>
      {club.description && <p className="relative mt-2 line-clamp-3 text-sm text-ink-soft">{club.description}</p>}
      <p className="relative mt-3 inline-flex items-center gap-1.5 text-sm text-ink-soft">
        <CalendarClock className="size-4" aria-hidden /> {tashkentDateTime(club.startsAt)} · {fmt(c.minutes, { n: club.durationMin })}
      </p>
      <p className="relative mt-1 text-xs text-ink-faint">{fmt(c.hostedBy, { name: club.host })}</p>

      {club.prompts.length > 0 && (
        <details className="relative mt-3 rounded-xl bg-surface-muted/70 px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium">{fmt(c.prompts, { n: club.prompts.length })}</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
            {club.prompts.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="relative mt-4">
        <div className="flex items-center justify-between text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" aria-hidden /> <span data-testid="club-seats">{fmt(c.seats, { n: club.going, total: club.capacity })}</span>
          </span>
          {full && !club.cancelled && <span className="font-semibold text-warning">{c.full}</span>}
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
          <div className={cn('h-full rounded-full', full ? 'bg-warning' : 'bg-brand')} style={{ width: `${seats}%` }} />
        </div>
      </div>

      {club.attendees && club.attendees.length > 0 && (
        <p className="relative mt-3 text-xs text-ink-soft" data-testid="club-attendees">
          {c.attendees}: {club.attendees.join(', ')}
        </p>
      )}

      {!past && !club.cancelled && (
        <div className="relative mt-auto flex flex-wrap gap-2 pt-5">
          {club.meetingUrl && (
            <a
              href={club.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="club-link"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-success px-3.5 text-sm font-semibold text-white hover:opacity-90"
            >
              <ExternalLink className="size-4" aria-hidden /> {c.openLink}
            </a>
          )}
          {club.isHost ? (
            <>
              <Button size="sm" variant="secondary" icon={<Pencil className="size-4" aria-hidden />} onClick={() => setEditing(true)}>
                {c.edit}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={pending}
                icon={<X className="size-4" aria-hidden />}
                onClick={() => window.confirm(c.cancelConfirm) && act(() => cancelClubAction(club.id))}
                data-testid="club-cancel"
              >
                {c.cancel}
              </Button>
            </>
          ) : club.joined ? (
            <Button size="sm" variant="ghost" loading={pending} icon={<LogOut className="size-4" aria-hidden />} onClick={() => act(() => leaveClubAction(club.id))} data-testid="club-leave">
              {c.leave}
            </Button>
          ) : (
            <Button size="sm" loading={pending} disabled={full} onClick={() => act(() => joinClubAction(club.id))} data-testid="club-join">
              {full ? c.full : c.join}
            </Button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="relative mt-3 rounded-xl bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}
    </article>
  );
}
