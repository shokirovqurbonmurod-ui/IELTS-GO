import type { Metadata } from 'next';
import Link from 'next/link';
import { Headphones, Lightbulb, MessagesSquare, Mic, ShieldCheck, Users } from 'lucide-react';
import { CEFR_LEVELS, PERMISSIONS, clubQuerySchema, type ClubView } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requireUser } from '@/lib/session';
import { getDictionary } from '@/i18n';
import { cn } from '@/lib/cn';
import { EmptyState } from '@/components/ui/misc';
import { ClubCard } from '@/components/community/club-card';
import { NewClub } from '@/components/community/club-form';

export const metadata: Metadata = { title: 'Speaking clubs' };

export default async function CommunityPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const parsed = clubQuerySchema.safeParse({ scope: sp.scope || undefined, level: sp.level || undefined });
  const q = parsed.success ? parsed.data : { scope: 'upcoming' as const };
  const user = await requireUser();
  const canHost = user.permissions.includes(PERMISSIONS.CLUB_HOST);
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const [{ t }, clubs] = await Promise.all([getDictionary(), apiFetch<ClubView[]>(`/clubs?${qs}`)]);
  const c = t.community.clubs;
  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(Object.entries({ ...q, ...patch }).filter(([k, v]) => v && !(k === 'scope' && v === 'upcoming')) as [string, string][]).toString();
    return `/community${next ? `?${next}` : ''}`;
  };
  const scopes = canHost ? (['upcoming', 'mine', 'hosting', 'past'] as const) : (['upcoming', 'mine', 'past'] as const);
  const tips = [
    { icon: Mic, text: c.tip1 },
    { icon: Headphones, text: c.tip2 },
    { icon: Lightbulb, text: c.tip3 },
    { icon: ShieldCheck, text: c.tip4 },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <section className="glass relative overflow-hidden rounded-3xl border border-line p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -left-16 -top-24 size-64 rounded-full bg-emerald-500/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 right-0 size-72 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Users className="size-3.5" aria-hidden /> {c.badge}
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{c.title}</h1>
            <p className="mt-1 max-w-xl text-sm text-ink-soft">{c.subtitle}</p>
          </div>
          {canHost && <NewClub />}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {scopes.map((s) => (
          <Link
            key={s}
            href={href({ scope: s })}
            aria-current={q.scope === s ? 'page' : undefined}
            className={cn('rounded-full border px-3.5 py-1.5 text-sm font-medium', q.scope === s ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft hover:text-ink')}
          >
            {c.scopes[s]}
          </Link>
        ))}
        <span className="mx-1 h-5 w-px bg-line" aria-hidden />
        {[undefined, ...CEFR_LEVELS].map((l) => (
          <Link
            key={l ?? 'all'}
            href={href({ level: l })}
            aria-current={q.level === l ? 'page' : undefined}
            className={cn('rounded-full px-3 py-1.5 text-xs font-semibold', q.level === l ? 'bg-ink text-surface' : 'bg-surface-muted text-ink-soft hover:text-ink')}
          >
            {l ?? c.allLevels}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        {clubs.length === 0 ? (
          <EmptyState icon={<MessagesSquare className="size-6" />} title={c.empty[q.scope]} text={canHost ? c.emptyHost : c.emptyText} />
        ) : (
          <ul className="grid content-start gap-4 sm:grid-cols-2">
            {clubs.map((club) => (
              <li key={club.id}>
                <ClubCard club={club} past={q.scope === 'past'} />
              </li>
            ))}
          </ul>
        )}
        <aside className="glass h-fit rounded-3xl border border-line p-5">
          <h2 className="font-display font-semibold">{c.howTitle}</h2>
          <ul className="mt-3 space-y-3">
            {tips.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-sm text-ink-soft">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Icon className="size-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
