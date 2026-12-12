import type { Metadata } from 'next';
import Link from 'next/link';
import { PERMISSIONS, type ChatReportView } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { PageTitle } from '@/components/admin/bars';
import { ChatReportRow } from '@/components/admin/chat-report-row';

export const metadata: Metadata = { title: 'Chat reports' };

export default async function ChatReportsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission(PERMISSIONS.USER_MANAGE);
  const status = (await searchParams).status === 'ALL' ? 'ALL' : 'OPEN';
  const [{ t }, items] = await Promise.all([getDictionary(), apiFetch<ChatReportView[]>(`/admin/chat-reports?status=${status}`)]);
  const x = t.chatMod;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <div className="mt-4 flex gap-1.5">
        {(['OPEN', 'ALL'] as const).map((s) => (
          <Link
            key={s}
            href={s === 'OPEN' ? '/admin/chat-reports' : '/admin/chat-reports?status=ALL'}
            aria-current={status === s ? 'page' : undefined}
            className={cn('rounded-full px-3 py-1.5 text-xs font-semibold', status === s ? 'bg-ink text-surface' : 'bg-surface-muted text-ink-soft hover:text-ink')}
          >
            {s === 'OPEN' ? x.open : x.all}
          </Link>
        ))}
      </div>
      <Card className="mt-4 p-0">
        {items.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint" data-testid="reports-empty">{x.empty}</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="report-list">
            {items.map((r) => (
              <ChatReportRow key={r.id} r={r} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
