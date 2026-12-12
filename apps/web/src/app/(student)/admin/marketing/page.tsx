import type { Metadata } from 'next';
import { PERMISSIONS, type BroadcastHistoryRow } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { PageTitle } from '@/components/admin/bars';
import { Broadcaster } from '@/components/admin/broadcaster';

export const metadata: Metadata = { title: 'Announcements' };

export default async function MarketingPage() {
  await requirePermission(PERMISSIONS.MARKETING_MANAGE);
  const [{ t }, history] = await Promise.all([getDictionary(), apiFetch<BroadcastHistoryRow[]>('/admin/notifications/history')]);
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title={t.adminx.marketing.title} subtitle={t.adminx.marketing.subtitle} />
      <Broadcaster history={history} />
    </div>
  );
}
