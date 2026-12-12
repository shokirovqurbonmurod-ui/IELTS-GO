import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { PERMISSIONS, adminAuditQuerySchema, type AdminAuditRow, type Paged } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { tashkentDateTime } from '@/lib/format';
import { getDictionary } from '@/i18n';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pager, selectClass } from '@/components/admin/pager';

export const metadata: Metadata = { title: 'Audit log' };

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission(PERMISSIONS.AUDIT_VIEW);
  const parsed = adminAuditQuerySchema.safeParse(await searchParams);
  const q = parsed.success ? parsed.data : { page: 1 };
  const params = { action: q.action || undefined };
  const qs = new URLSearchParams(Object.entries({ ...params, page: String(q.page) }).filter((e): e is [string, string] => !!e[1]));
  const [{ t }, data] = await Promise.all([getDictionary(), apiFetch<Paged<AdminAuditRow>>(`/admin/audit?${qs.toString()}`)]);
  const a = t.admin.audit;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{a.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{a.subtitle}</p>
      <form className="mt-6 flex gap-2" role="search">
        <input name="action" defaultValue={params.action} placeholder={a.filter} aria-label={a.filter} className={`${selectClass} min-w-64 flex-1 font-mono`} />
        <Button type="submit" variant="secondary" size="sm" className="h-10" aria-label={a.filter} icon={<Search className="size-4" aria-hidden />} />
      </form>
      <Card className="mt-4 overflow-x-auto p-0">
        {data.items.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{a.empty}</p>
        ) : (
          <table className="w-full min-w-[720px] text-sm" data-testid="audit-table">
            <tbody className="divide-y divide-line">
              {data.items.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-ink-soft">{tashkentDateTime(r.createdAt)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{r.action}</td>
                  <td className="px-4 py-2.5">{r.actor ?? <span className="text-ink-faint">{a.system}</span>}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-ink-faint">{r.entityType ? `${r.entityType}:${r.entityId ?? ''}` : ''}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-ink-faint">{r.ip ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Pager t={t} base="/admin/audit" params={params} page={data.page} pageSize={data.pageSize} total={data.total} />
    </div>
  );
}
