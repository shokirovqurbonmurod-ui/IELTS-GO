'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, Coins, Flame, Gift, Lock, ShoppingBag, Snowflake, Sparkles, Target } from 'lucide-react';
import { MAX_STREAK_FREEZES, STREAK_FREEZE_PRICE, addDays, type GamificationSummary } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { buyFreezeAction, claimChallengeAction, claimMissionAction } from '@/app/(student)/achievements/actions';
import { BadgeIcon } from './badge-icon';

/** dd.mm.yyyy in Tashkent time, identical on server and client. */
export function tashkentDate(isoString: string) {
  const d = new Date(new Date(isoString).getTime() + 5 * 3600_000).toISOString().slice(0, 10);
  const [y, m, day] = d.split('-');
  return `${day}.${m}.${y}`;
}
const dmy = (iso: string) => iso.split('-').reverse().join('.');

function ErrorNote({ code }: { code?: string }) {
  const { t } = useI18n();
  if (!code) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
      {(t.errors as Record<string, string>)[code] ?? t.errors.unknown}
    </p>
  );
}

export function RewardsBoard({ data }: { data: GamificationSummary }) {
  const { t } = useI18n();
  const g = t.gamification;
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const run = (id: string, fn: () => Promise<{ ok: boolean; error?: string }>, okText?: string) =>
    startTransition(async () => {
      setBusy(id);
      setError(undefined);
      setNotice(undefined);
      const r = await fn();
      if (!r.ok) setError(r.error);
      else if (okText) setNotice(okText);
      setBusy(null);
    });

  const earned = data.achievements.filter((a) => a.earnedAt).length;
  const lvl = data.level;
  const canBuy = data.coins >= STREAK_FREEZE_PRICE && data.streak.freezes < MAX_STREAK_FREEZES;

  return (
    <div className="mt-6 space-y-5">
      {data.newlyEarned.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl bg-brand-gradient px-4 py-3 text-white" role="status">
          <Sparkles className="size-5 shrink-0" aria-hidden />
          <p className="text-sm font-semibold">
            {g.newBadge} {data.newlyEarned.map((k) => g.achievements[k as keyof typeof g.achievements]?.title ?? k).join(', ')}
          </p>
        </div>
      )}

      {/* Level · coins · streak */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card data-testid="level-card">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">XP</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{fmt(g.level, { n: lvl.level })}</p>
          <ProgressBar value={(lvl.xpInLevel / lvl.xpForNext) * 100} className="mt-3" label={fmt(g.xpToNext, { xp: lvl.xpInLevel, next: lvl.xpForNext, n: lvl.level + 1 })} />
          <p className="mt-2 text-xs text-ink-faint">
            {fmt(g.xpToNext, { xp: lvl.xpInLevel, next: lvl.xpForNext, n: lvl.level + 1 })} · {fmt(g.totalXp, { n: lvl.totalXp })}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-warning">{g.coins}</p>
          <p className="mt-1 flex items-center gap-2 font-display text-3xl font-extrabold" data-testid="coins">
            <Coins className="size-7 text-warning" aria-hidden /> {data.coins}
          </p>
          <p className="mt-2 text-xs text-ink-faint">{t.gamification.tiers[data.leagueTier]} · {t.nav.league}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-danger">{g.streak}</p>
          <p className="mt-1 flex items-center gap-2 font-display text-3xl font-extrabold" data-testid="streak">
            <Flame className={cn('size-7', data.streak.studiedToday ? 'text-danger' : 'text-ink-faint')} aria-hidden /> {fmt(g.days, { n: data.streak.current })}
          </p>
          <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-ink-faint">
            <span>{fmt(g.longest, { n: data.streak.longest })}</span>
            <span className="inline-flex items-center gap-1">
              <Snowflake className="size-3.5 text-brand" aria-hidden /> {fmt(g.freezes, { n: data.streak.freezes })}
            </span>
          </p>
        </Card>
      </div>

      {notice && <p className="rounded-xl bg-success/10 px-4 py-2.5 text-sm font-medium text-success">{notice}</p>}
      <ErrorNote code={error} />

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Missions */}
        <Card className="lg:col-span-3">
          <CardHeader title={g.missions} subtitle={g.missionsHint} icon={<Target className="size-4" />} />
          <ul className="space-y-3" data-testid="missions">
            {data.missions.map((m) => {
              const done = m.progress >= m.target;
              return (
                <li key={m.key} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3" data-mission={m.key}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{fmt(g.mission[m.key], { n: m.target })}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <ProgressBar value={(m.progress / m.target) * 100} className="max-w-48" label={g.mission[m.key]} />
                      <span className="text-xs tabular-nums text-ink-faint">
                        {m.progress}/{m.target}
                      </span>
                    </div>
                  </div>
                  {m.claimed ? (
                    <Badge tone="success">
                      <CheckCircle2 className="size-3.5" aria-hidden /> {g.claimed}
                    </Badge>
                  ) : (
                    <Button size="sm" disabled={!done} loading={busy === m.key} icon={<Coins className="size-4" />} onClick={() => run(m.key, () => claimMissionAction(m.key))}>
                      {done ? g.claim : fmt(g.reward, { n: m.coins })}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-5 border-t border-line pt-5" data-testid="challenge">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Gift className="size-4 text-violet" aria-hidden /> {g.challenge}
                </p>
                <p className="mt-1 text-sm text-ink-soft">{fmt(g.challengeText[data.challenge.key], { n: data.challenge.target })}</p>
                <p className="text-xs text-ink-faint">{fmt(g.challengeEnds, { date: dmy(addDays(data.challenge.weekStart, 6)) })}</p>
              </div>
              {data.challenge.claimed ? (
                <Badge tone="success">{g.claimed}</Badge>
              ) : (
                <Button
                  size="sm"
                  disabled={data.challenge.progress < data.challenge.target}
                  loading={busy === 'challenge'}
                  icon={<Coins className="size-4" />}
                  onClick={() => run('challenge', claimChallengeAction)}
                >
                  {data.challenge.progress >= data.challenge.target ? g.claim : fmt(g.reward, { n: data.challenge.coins })}
                </Button>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <ProgressBar value={(data.challenge.progress / data.challenge.target) * 100} label={g.challenge} />
              <span className="shrink-0 text-xs tabular-nums text-ink-faint">
                {data.challenge.progress}/{data.challenge.target}
              </span>
            </div>
          </div>
        </Card>

        {/* Shop */}
        <Card className="lg:col-span-2">
          <CardHeader title={g.shop} icon={<ShoppingBag className="size-4" />} />
          <div className="rounded-xl border border-line p-4">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-brand/12 text-brand">
                <Snowflake className="size-6" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{g.buyFreeze}</p>
                <p className="text-xs text-ink-faint">{fmt(g.freezes, { n: data.streak.freezes })}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-ink-soft">{g.freezeHint}</p>
            <Button
              className="mt-3 w-full"
              disabled={!canBuy}
              loading={busy === 'freeze'}
              icon={<Coins className="size-4" />}
              onClick={() => run('freeze', buyFreezeAction, g.bought)}
            >
              {fmt(g.price, { n: STREAK_FREEZE_PRICE })}
            </Button>
          </div>
        </Card>
      </div>

      {/* Badges */}
      <Card>
        <CardHeader title={g.badges} subtitle={fmt(g.badgesEarned, { n: earned, total: data.achievements.length })} icon={<Sparkles className="size-4" />} />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="badges">
          {data.achievements.map((a) => {
            const text = g.achievements[a.key as keyof typeof g.achievements];
            const got = !!a.earnedAt;
            return (
              <li key={a.key} data-badge={a.key} data-earned={got} className={cn('flex gap-3 rounded-xl border p-3.5', got ? 'border-warning/40 bg-warning/5' : 'border-line')}>
                <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl', got ? 'bg-gradient-to-br from-warning to-danger text-white' : 'bg-surface-muted text-ink-faint')}>
                  {got ? <BadgeIcon icon={a.icon} className="size-6" /> : <Lock className="size-5" aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{text?.title ?? a.title}</p>
                  <p className="text-xs text-ink-soft">{text?.text}</p>
                  {got ? (
                    <p className="mt-1 text-[11px] text-ink-faint">{fmt(g.earnedOn, { date: tashkentDate(a.earnedAt!) })}</p>
                  ) : (
                    <div className="mt-1.5 flex items-center gap-2">
                      <ProgressBar value={(a.progress / a.target) * 100} className="h-1.5" label={text?.title ?? a.title} />
                      <span className="shrink-0 text-[11px] tabular-nums text-ink-faint">
                        {a.progress}/{a.target}
                      </span>
                    </div>
                  )}
                  {a.coinReward > 0 && <p className="mt-1 text-[11px] font-semibold text-warning">{fmt(g.reward, { n: a.coinReward })}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
