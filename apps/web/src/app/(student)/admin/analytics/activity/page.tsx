import type { Metadata } from 'next';
import { PERMISSIONS, type ActivityAnalytics } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Bars, PageTitle } from '@/components/admin/bars';

export const metadata: Metadata = { title: 'Activity' };

export default async function ActivityPage() {
  await requirePermission(PERMISSIONS.ANALYTICS_VIEW);
  const [{ t }, a] = await Promise.all([getDictionary(), apiFetch<ActivityAnalytics>('/admin/analytics/activity')]);
  const x = t.adminx.activity;
  const label = (d: string) => d.slice(8);
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">{x.avgMinutes}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums" data-testid="avg-minutes">{a.avgMinutesPerActive}</p>
        </Card>
        <Card className="md:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">{x.retention}</p>
          {a.retention.cohort === 0 ? (
            <p className="mt-2 text-sm text-ink-faint">{x.noCohort}</p>
          ) : (
            <>
              <div className="mt-2 flex gap-8">
                <p>
                  <span className="font-display text-3xl font-extrabold tabular-nums">{a.retention.week1}%</span>
                  <span className="block text-xs text-ink-soft">{x.week1}</span>
                </p>
                <p>
                  <span className="font-display text-3xl font-extrabold tabular-nums">{a.retention.week2}%</span>
                  <span className="block text-xs text-ink-soft">{x.week2}</span>
                </p>
              </div>
              <p className="mt-2 text-xs text-ink-faint">{fmt(x.cohort, { n: a.retention.cohort })}</p>
            </>
          )}
        </Card>
      </div>
      <Card className="mt-5">
        <CardHeader title={x.activeDay} />
        <Bars testId="active-chart" data={a.days.map((d) => ({ label: label(d.date), title: d.date, value: d.active }))} />
      </Card>
      <Card className="mt-5">
        <CardHeader title={x.minutes} />
        <Bars color="bg-violet" data={a.days.map((d) => ({ label: label(d.date), title: d.date, value: d.minutes }))} />
      </Card>
    </div>
  );
}
