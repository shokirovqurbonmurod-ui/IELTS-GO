import type { Metadata } from 'next';
import { Activity, BookCheck, Users, Wallet } from 'lucide-react';
import { PERMISSIONS, type AdminStats } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { adminNavFor } from '@/components/admin/admin-nav-config';
import { sum } from '@/lib/format';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card, CardHeader } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Admin' };

function Stat({ icon, label, value, note, testId }: { icon: React.ReactNode; label: string; value: string; note?: string; testId?: string }) {
  return (
    <Card data-testid={testId}>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">
        {icon} {label}
      </div>
      <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-ink-soft">{note}</p>}
    </Card>
  );
}

export default async function AdminOverviewPage() {
  const user = await requireUser();
  if (!user.permissions.includes(PERMISSIONS.ANALYTICS_VIEW)) {
    // Roles without statistics land on the first admin page they may open.
    const first = adminNavFor(user.permissions)[0]?.items[0]?.href;
    redirect(first && first !== '/admin' ? first : '/dashboard');
  }
  const [{ t }, s] = await Promise.all([getDictionary(), apiFetch<AdminStats>('/admin/stats')]);
  const o = t.admin.overview;
  const cur = t.landing.pricing.currency;
  const maxSignup = Math.max(1, ...s.signups14d.map((d) => d.count));
  const maxLevel = Math.max(1, ...s.levels.map((l) => l.count));
  const planName = (k: string) => t.landing.pricing.plans[k as keyof typeof t.landing.pricing.plans]?.name ?? k;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{o.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{o.subtitle}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          testId="stat-users"
          icon={<Users className="size-4" aria-hidden />}
          label={o.users}
          value={sum(s.users.total)}
          note={`${fmt(o.newWeek, { n: s.users.new7d })}${s.users.suspended ? ` · ${fmt(o.suspended, { n: s.users.suspended })}` : ''}`}
        />
        <Stat icon={<Activity className="size-4" aria-hidden />} label={o.activeToday} value={sum(s.activeToday)} note={fmt(o.active7d, { n: s.active7d })} />
        <Stat icon={<BookCheck className="size-4" aria-hidden />} label={o.lessons7d} value={sum(s.lessonsCompleted7d)} />
        <Stat
          icon={<Wallet className="size-4" aria-hidden />}
          label={o.revenue}
          value={`${sum(s.revenueMonthUzs)} ${cur}`}
          note={fmt(o.prevMonth, { sum: `${sum(s.revenuePrevMonthUzs)} ${cur}` })}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={o.signups} />
          <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label={s.signups14d.map((d) => `${d.date}: ${d.count}`).join(', ')} data-testid="signups-chart">
            {s.signups14d.map((d) => (
              <div key={d.date} className="group flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] font-semibold tabular-nums text-ink-soft">{d.count || ''}</span>
                <div className="w-full rounded-t-md bg-brand" style={{ height: `${Math.max(2, (d.count / maxSignup) * 120)}px`, opacity: d.count ? 1 : 0.25 }} />
                <span className="text-[10px] tabular-nums text-ink-faint">{d.date.slice(8)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title={o.subs} />
          {s.subscriptions.length === 0 ? (
            <p className="mt-3 text-sm text-ink-faint">{o.noSubs}</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {s.subscriptions.map((x) => (
                <li key={x.plan} className="flex items-center justify-between">
                  <span className="font-medium">{planName(x.plan)}</span>
                  <span className="tabular-nums text-ink-soft">
                    {x.active} {o.active} · {x.trialing} {o.trialing}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title={o.levels} />
          <ul className="mt-3 space-y-2">
            {s.levels.map((l) => (
              <li key={l.level ?? 'none'} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 font-medium">{l.level ?? o.noLevel}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-violet" style={{ width: `${(l.count / maxLevel) * 100}%` }} />
                </div>
                <span className="w-12 text-right tabular-nums text-ink-soft">{l.count}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
