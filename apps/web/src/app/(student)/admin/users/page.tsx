import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { PERMISSIONS, adminUsersQuerySchema, type AdminRole, type AdminUserRow, type Paged } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pager, selectClass } from '@/components/admin/pager';
import { UserRowItem } from '@/components/admin/user-row';

export const metadata: Metadata = { title: 'Users' };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requirePermission(PERMISSIONS.USER_MANAGE);
  const raw = await searchParams;
  const parsed = adminUsersQuerySchema.safeParse(raw);
  const q = parsed.success ? parsed.data : { page: 1 };
  const params = { q: q.q || undefined, role: q.role || undefined, status: q.status || undefined };
  const qs = new URLSearchParams(Object.entries({ ...params, page: String(q.page) }).filter((e): e is [string, string] => !!e[1]));
  const [{ t }, data, roles] = await Promise.all([
    getDictionary(),
    apiFetch<Paged<AdminUserRow>>(`/admin/users?${qs.toString()}`),
    apiFetch<AdminRole[]>('/admin/roles'),
  ]);
  const u = t.admin.users;
  const roleLabel = (n: string) => t.admin.roles.names[n as keyof typeof t.admin.roles.names] ?? n;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{u.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{u.subtitle}</p>

      <form className="mt-6 flex flex-wrap items-center gap-2" role="search">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">{u.search}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input name="q" defaultValue={params.q} placeholder={u.search} className={`${selectClass} w-full pl-9`} data-testid="user-search" />
        </label>
        <select name="role" defaultValue={params.role ?? ''} className={selectClass} aria-label={u.allRoles}>
          <option value="">{u.allRoles}</option>
          {roles.map((r) => (
            <option key={r.id} value={r.name}>
              {roleLabel(r.name)}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={params.status ?? ''} className={selectClass} aria-label={u.allStatuses}>
          <option value="">{u.allStatuses}</option>
          <option value="ACTIVE">{u.status.ACTIVE}</option>
          <option value="SUSPENDED">{u.status.SUSPENDED}</option>
        </select>
        <Button type="submit" variant="secondary" size="sm" className="h-10" aria-label={u.search}>
          <Search className="size-4" aria-hidden />
        </Button>
      </form>

      <Card className="mt-4 p-0">
        {data.items.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{u.empty}</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="user-list">
            {data.items.map((row) => (
              <UserRowItem
                key={row.id}
                row={row}
                isMe={row.id === me.id}
                canEditRoles={me.permissions.includes(PERMISSIONS.ROLE_MANAGE)}
                roles={roles.map((r) => ({ name: r.name, permissions: r.permissions }))}
                myPermissions={me.permissions}
              />
            ))}
          </ul>
        )}
      </Card>
      <Pager t={t} base="/admin/users" params={params} page={data.page} pageSize={data.pageSize} total={data.total} />
    </div>
  );
}
