import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { AdminNav } from '@/components/admin/admin-nav';
import { ADMIN_AREA_PERMISSIONS } from '@/components/admin/admin-nav-config';

/** Admin area: its own grouped menu. Every page and API route still checks its own permission. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!ADMIN_AREA_PERMISSIONS.some((p) => user.permissions.includes(p))) notFound();
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
      <AdminNav permissions={user.permissions} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
