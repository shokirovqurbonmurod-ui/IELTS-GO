import type { Metadata } from 'next';
import Link from 'next/link';
import { PERMISSIONS, adminSubsQuerySchema, type AdminSubscriptionRow, type Paged } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { PageTitle } from '@/components/admin/bars';
import { Pager } from '@/components/admin/pager';
import { GrantForm, SubscriptionRowItem } from '@/components/admin/subscriptions';

export const metadata: Metadata = { title: 'Subscriptions' };

export default async function SubscriptionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission(PERMISSIONS.BILLING_MANAGE);
  const parsed = adminSubsQuerySchema.safeParse(await searchParams);
  const q = parsed.success ? parsed.data : { scope: 'active' as const, page: 1 };
  const [{ t }, data] = await Promise.all([getDictionary(), apiFetch<Paged<AdminSubscriptionRow>>(`/admin/subscriptions?scope=${q.scope}&page=${q.page}`)]);
  const x = t.adminx.subs;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <GrantForm />
      <div className="mt-6 flex gap-1 rounded-xl bg-surface-muted p-1 text-sm" role="tablist">
        {(['active', 'all'] as const).map((s) => (
          <Link
            key={s}
            href={`/admin/subscriptions?scope=${s}`}
            role="tab"
            aria-selected={q.scope === s}
            className={cn('flex-1 rounded-lg px-3 py-1.5 text-center font-medium', q.scope === s ? 'bg-surface-solid shadow-sm' : 'text-ink-soft')}
          >
            {s === 'active' ? x.active : x.all}
          </Link>
        ))}
      </div>
      <Card className="mt-4 p-0">
        {data.items.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{x.empty}</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="sub-list">
            {data.items.map((s) => (
              <SubscriptionRowItem key={s.id} s={s} />
            ))}
          </ul>
        )}
      </Card>
      <Pager t={t} base="/admin/subscriptions" params={{ scope: q.scope }} page={data.page} pageSize={data.pageSize} total={data.total} />
    </div>
  );
}
