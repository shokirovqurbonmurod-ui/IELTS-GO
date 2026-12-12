import type { Metadata } from 'next';
import { PERMISSIONS, type AdminRole } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { RoleBuilder } from '@/components/admin/role-builder';

export const metadata: Metadata = { title: 'Roles' };

export default async function AdminRolesPage() {
  const me = await requirePermission(PERMISSIONS.USER_MANAGE);
  const [{ t }, roles] = await Promise.all([getDictionary(), apiFetch<AdminRole[]>('/admin/roles')]);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.admin.roles.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.admin.roles.subtitle}</p>
      <RoleBuilder roles={roles} myPermissions={me.permissions} canManage={me.permissions.includes(PERMISSIONS.ROLE_MANAGE)} />
    </div>
  );
}
