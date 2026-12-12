import type { Metadata } from 'next';
import { PERMISSIONS, type PlacementAnalytics } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Bars, PageTitle } from '@/components/admin/bars';

export const metadata: Metadata = { title: 'Placement test' };

export default async function PlacementStatsPage() {
  await requirePermission(PERMISSIONS.ANALYTICS_VIEW);
  const [{ t }, p] = await Promise.all([getDictionary(), apiFetch<PlacementAnalytics>('/admin/analytics/placement')]);
  const x = t.adminx.placement;
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">{x.completed}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums" data-testid="placement-completed">{p.completed}</p>
          <p className="mt-1 text-xs text-ink-soft">{fmt(x.last30, { n: p.last30d })}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">{x.notTaken}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{p.notTaken}</p>
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title={x.byLevel} />
        <Bars color="bg-violet" height={140} data={p.byLevel.map((l) => ({ label: l.level, value: l.count }))} />
      </Card>
    </div>
  );
}
