import type { Metadata } from 'next';
import { PERMISSIONS, type GamificationAnalytics } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { sum } from '@/lib/format';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Bars, PageTitle } from '@/components/admin/bars';

export const metadata: Metadata = { title: 'Gamification' };

export default async function GamificationStatsPage() {
  await requirePermission(PERMISSIONS.ANALYTICS_VIEW);
  const [{ t }, g] = await Promise.all([getDictionary(), apiFetch<GamificationAnalytics>('/admin/analytics/gamification')]);
  const x = t.adminx.gamification;
  const badgeTitle = (key: string, fallback: string) => (t.gamification.achievements as Record<string, { title: string }>)[key]?.title ?? fallback;
  const tierName = (k: string) => (t.gamification.tiers as Record<string, string>)[k] ?? k;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          [x.xp7d, sum(g.xp7d)],
          [x.issued, sum(g.coinsIssued30d)],
          [x.spent, sum(g.coinsSpent30d)],
        ].map(([label, value]) => (
          <Card key={label}>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">{label}</p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{value}</p>
          </Card>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={x.top} />
          {g.topWeek.length === 0 ? (
            <p className="mt-3 text-sm text-ink-faint">{x.noTop}</p>
          ) : (
            <ol className="mt-3 space-y-2 text-sm" data-testid="top-week">
              {g.topWeek.map((u, i) => (
                <li key={u.userId} className="flex items-center gap-3">
                  <span className="w-5 text-right font-semibold tabular-nums text-ink-faint">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {u.fullName || u.email} <span className="text-xs text-ink-faint">{u.email}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{u.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card>
          <CardHeader title={x.tiers} />
          <Bars color="bg-warning" data={g.tiers.map((d) => ({ label: tierName(d.tier), value: d.count }))} />
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={x.badges} />
          <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {g.achievements.map((a) => (
              <li key={a.key} className="flex items-center justify-between gap-3">
                <span className="truncate">{badgeTitle(a.key, a.title)}</span>
                <span className="shrink-0 tabular-nums text-ink-soft">
                  {a.earned} · {fmt(x.coins, { n: a.coinReward })}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
