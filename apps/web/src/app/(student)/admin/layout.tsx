import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { ADMIN_AREA_PERMISSIONS } from '@/components/admin/admin-nav-config';

/** Admin area: its menu lives in the main sidebar. Every page and API route still checks its own permission. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!ADMIN_AREA_PERMISSIONS.some((p) => user.permissions.includes(p))) notFound();
  return (
    <div className="min-w-0">{children}</div>
  );
}
