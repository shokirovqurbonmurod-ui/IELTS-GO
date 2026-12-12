import type { Metadata } from 'next';
import { Filter } from 'lucide-react';
import { PERMISSIONS, adminPaymentsQuerySchema, type AdminPaymentsResponse } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { sum, tashkentDateTime } from '@/lib/format';
import { getDictionary } from '@/i18n';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Pager, selectClass } from '@/components/admin/pager';

export const metadata: Metadata = { title: 'Payments' };

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission(PERMISSIONS.BILLING_MANAGE);
  const parsed = adminPaymentsQuerySchema.safeParse(await searchParams);
  const q = parsed.success ? parsed.data : { page: 1 };
  const params = { status: q.status || undefined, provider: q.provider || undefined };
  const qs = new URLSearchParams(Object.entries({ ...params, page: String(q.page) }).filter((e): e is [string, string] => !!e[1]));
  const [{ t }, data] = await Promise.all([getDictionary(), apiFetch<AdminPaymentsResponse>(`/admin/payments?${qs.toString()}`)]);
  const p = t.admin.payments;
  const cur = t.landing.pricing.currency;
  const ps = t.billing.pstatus;
  const plans = t.landing.pricing.plans as Record<string, { name: string }>;
  const max = Math.max(1, ...data.monthly.map((m) => m.amountUzs));

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{p.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{p.subtitle}</p>

      <Card className="mt-6">
        <CardHeader title={p.monthly} />
        <div className="mt-4 grid grid-cols-6 items-end gap-3" data-testid="monthly">
          {data.monthly.map((m) => (
            <div key={m.month} className="flex flex-col items-center gap-1">
              <span className="text-[11px] font-semibold tabular-nums text-ink-soft">{m.amountUzs ? sum(m.amountUzs) : '0'}</span>
              <div className="w-full rounded-t-md bg-success" style={{ height: `${Math.max(3, (m.amountUzs / max) * 110)}px`, opacity: m.amountUzs ? 1 : 0.25 }} />
              <span className="text-[11px] tabular-nums text-ink-faint">{m.month.slice(5)}.{m.month.slice(0, 4)}</span>
            </div>
          ))}
        </div>
      </Card>

      <form className="mt-5 flex flex-wrap items-center gap-2">
        <select name="status" defaultValue={params.status ?? ''} className={selectClass} aria-label={p.cols.status}>
          <option value="">{p.all}</option>
          {(['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'] as const).map((s) => (
            <option key={s} value={s}>
              {ps[s]}
            </option>
          ))}
        </select>
        <select name="provider" defaultValue={params.provider ?? ''} className={selectClass} aria-label={p.provider}>
          <option value="">{p.provider}: {p.all}</option>
          <option value="payme">Payme</option>
          <option value="click">Click</option>
        </select>
        <Button type="submit" variant="secondary" size="sm" className="h-10" aria-label={p.cols.status} icon={<Filter className="size-4" aria-hidden />} />
      </form>

      <Card className="mt-4 overflow-x-auto p-0">
        {data.items.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{p.empty}</p>
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-ink-faint">
              <tr className="border-b border-line">
                <th className="px-4 py-3 font-semibold">{p.cols.date}</th>
                <th className="px-4 py-3 font-semibold">{p.cols.user}</th>
                <th className="px-4 py-3 font-semibold">{p.cols.plan}</th>
                <th className="px-4 py-3 text-right font-semibold">{p.cols.amount}</th>
                <th className="px-4 py-3 font-semibold">{p.cols.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((x) => (
                <tr key={x.id}>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{tashkentDateTime(x.createdAt)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{x.fullName || '—'}</p>
                    <p className="text-xs text-ink-soft">{x.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    {x.planKey ? (plans[x.planKey]?.name ?? x.planKey) : '—'}
                    {x.months ? ` · ${x.months}` : ''}
                    <span className="block text-xs capitalize text-ink-faint">
                      {x.provider}
                      {x.discountPct ? ` · −${x.discountPct}%` : ''}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">
                    {sum(x.amountUzs)} {cur}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={x.status === 'SUCCEEDED' ? 'success' : x.status === 'PENDING' ? 'warning' : 'neutral'}>{ps[x.status]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Pager t={t} base="/admin/payments" params={params} page={data.page} pageSize={data.pageSize} total={data.total} />
    </div>
  );
}
