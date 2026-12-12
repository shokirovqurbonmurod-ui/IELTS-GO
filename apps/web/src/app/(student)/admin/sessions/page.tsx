import type { Metadata } from 'next';
import { z } from 'zod';
import { PERMISSIONS, type AdminSessionRow, type Paged } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { Card } from '@/components/ui/card';
import { PageTitle } from '@/components/admin/bars';
import { Pager } from '@/components/admin/pager';
import { SessionRow } from '@/components/admin/session-row';

export const metadata: Metadata = { title: 'Sessions' };

export default async function SessionsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const me = await requirePermission(PERMISSIONS.USER_MANAGE);
  const page = z.coerce.number().int().min(1).catch(1).parse((await searchParams).page ?? 1);
  const [{ t }, data] = await Promise.all([getDictionary(), apiFetch<Paged<AdminSessionRow>>(`/admin/sessions?page=${page}`)]);
  const x = t.adminx.sessions;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <Card className="mt-6 p-0">
        {data.items.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{x.empty}</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="session-list">
            {data.items.map((s) => (
              <SessionRow key={s.familyId} s={s} isMe={s.userId === me.id} />
            ))}
          </ul>
        )}
      </Card>
      <Pager t={t} base="/admin/sessions" params={{}} page={data.page} pageSize={data.pageSize} total={data.total} />
    </div>
  );
}
