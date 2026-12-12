import type { Metadata } from 'next';
import { ArrowDown, ArrowUp, Clock, Crown, Medal } from 'lucide-react';
import { LEAGUE_TIERS, type LeagueView } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/button';

export const metadata: Metadata = { title: 'League' };

const TIER_STYLE: Record<string, string> = {
  BRONZE: 'from-[#c9884c] to-[#8a5a2b]',
  SILVER: 'from-[#c7ced8] to-[#7d8796]',
  GOLD: 'from-[#f6c445] to-[#d38b0c]',
  PLATINUM: 'from-[#7fe0d8] to-[#2b8f9c]',
  DIAMOND: 'from-[#8fb8ff] to-[#6a4cff]',
};

export default async function LeaguePage() {
  const [{ t }, league] = await Promise.all([getDictionary(), apiFetch<LeagueView>('/gamification/league')]);
  const g = t.gamification;
  const l = g.league;
  const tierName = g.tiers[league.tier];
  // Time left is computed at request time on the server (no client clock → no hydration mismatch).
  // eslint-disable-next-line react-hooks/purity
  const left = Math.max(0, new Date(league.endsAt).getTime() - Date.now());
  const d = Math.floor(left / 86_400_000);
  const h = Math.floor((left % 86_400_000) / 3_600_000);
  const n = league.standings.length;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{l.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{l.subtitle}</p>

      {/* Tier ladder */}
      <div className="mt-6 flex items-end justify-between gap-2" aria-label={tierName}>
        {LEAGUE_TIERS.map((tier) => {
          const current = tier === league.tier;
          return (
            <div key={tier} className="flex flex-1 flex-col items-center gap-1.5">
              <span
                className={cn(
                  'grid place-items-center rounded-2xl bg-gradient-to-br text-white shadow-sm transition-all',
                  TIER_STYLE[tier],
                  current ? 'size-16 ring-4 ring-brand/30' : 'size-11 opacity-45',
                )}
              >
                <Crown className={current ? 'size-8' : 'size-5'} aria-hidden />
              </span>
              <span className={cn('text-[11px] font-semibold', current ? 'text-ink' : 'text-ink-faint')}>{g.tiers[tier]}</span>
            </div>
          );
        })}
      </div>

      {league.lastWeek && (
        <Card className="mt-6" data-testid="last-week">
          <p className="text-sm text-ink">{fmt(l.lastWeek, { rank: league.lastWeek.rank, xp: league.lastWeek.xp })}</p>
          <p className="mt-1 text-sm font-semibold text-ink">
            {LEAGUE_TIERS.indexOf(league.lastWeek.newTier) > LEAGUE_TIERS.indexOf(league.lastWeek.oldTier)
              ? fmt(l.movedUp, { tier: g.tiers[league.lastWeek.newTier] })
              : LEAGUE_TIERS.indexOf(league.lastWeek.newTier) < LEAGUE_TIERS.indexOf(league.lastWeek.oldTier)
                ? fmt(l.movedDown, { tier: g.tiers[league.lastWeek.newTier] })
                : fmt(l.stayed, { tier: g.tiers[league.lastWeek.newTier] })}
          </p>
          {league.lastWeek.coins > 0 && <p className="mt-1 text-sm font-semibold text-warning">{fmt(l.prize, { n: league.lastWeek.coins })}</p>}
        </Card>
      )}

      <Card className="mt-6">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">
            {tierName} · {t.nav.league}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
            <Clock className="size-3.5" aria-hidden /> {fmt(l.endsIn, { d, h })}
          </span>
        </header>

        {!league.joined ? (
          <div className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center">
            <p className="mx-auto max-w-sm text-sm text-ink-soft">{l.notJoined}</p>
            <LinkButton href="/learning" size="sm" className="mt-4">
              {l.toLessons}
            </LinkButton>
          </div>
        ) : (
          <ol className="divide-y divide-line" data-testid="standings">
            {league.standings.map((r) => {
              const up = r.rank <= league.zones.promote;
              const down = league.zones.demote > 0 && r.rank > n - league.zones.demote;
              return (
                <li
                  key={r.rank}
                  className={cn('flex items-center gap-3 px-2 py-2.5', r.isMe && 'rounded-xl bg-brand/8 ring-1 ring-brand/25')}
                  data-me={r.isMe || undefined}
                >
                  <span className="w-7 text-center font-display text-sm font-bold tabular-nums text-ink-soft">
                    {r.rank <= 3 ? <Medal className={cn('mx-auto size-5', ['text-warning', 'text-ink-faint', 'text-[#c9884c]'][r.rank - 1])} aria-label={String(r.rank)} /> : r.rank}
                  </span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-bold text-ink-soft">
                    {r.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                    {r.name}
                    {r.isMe && <span className="ml-1.5 text-xs font-semibold text-brand">({l.you})</span>}
                  </span>
                  {up && <ArrowUp className="size-4 text-success" aria-label={l.promote} />}
                  {down && <ArrowDown className="size-4 text-danger" aria-label={l.demote} />}
                  <span className="w-16 text-right text-sm font-semibold tabular-nums text-ink">{fmt(l.xp, { n: r.xp })}</span>
                </li>
              );
            })}
          </ol>
        )}
        {league.joined && (
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-faint">
            {league.zones.promote > 0 && (
              <span className="inline-flex items-center gap-1">
                <ArrowUp className="size-3.5 text-success" aria-hidden /> {l.promote}: 1–{league.zones.promote}
              </span>
            )}
            {league.zones.demote > 0 && (
              <span className="inline-flex items-center gap-1">
                <ArrowDown className="size-3.5 text-danger" aria-hidden /> {l.demote}
              </span>
            )}
          </p>
        )}
      </Card>
    </div>
  );
}
