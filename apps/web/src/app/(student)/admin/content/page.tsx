import type { Metadata } from 'next';
import { PERMISSIONS, type AdminCourseTree } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { PageTitle } from '@/components/admin/bars';
import { ContentTree } from '@/components/admin/content-tree';

export const metadata: Metadata = { title: 'Courses & lessons' };

export default async function ContentPage() {
  const me = await requirePermission(PERMISSIONS.CONTENT_EDIT);
  const [{ t }, courses] = await Promise.all([getDictionary(), apiFetch<AdminCourseTree[]>('/admin/content/courses')]);
  const canPublish = me.permissions.includes(PERMISSIONS.CONTENT_PUBLISH);
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={t.adminx.content.title} subtitle={t.adminx.content.subtitle} />
      {!canPublish && <p className="mt-3 rounded-xl bg-warning/10 px-4 py-2.5 text-sm text-warning">{t.adminx.content.readOnly}</p>}
      <ContentTree courses={courses} canPublish={canPublish} />
    </div>
  );
}
