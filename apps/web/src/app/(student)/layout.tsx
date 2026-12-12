import { requireUser } from '@/lib/session';
import { getDictionary } from '@/i18n';
import { Sidebar } from '@/components/shell/sidebar';
import { Topbar } from '@/components/shell/topbar';
import { TabBar } from '@/components/shell/tab-bar';

/** Private area. proxy.ts redirects anonymous users; requireUser() is the server-side guarantee. */
export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { t } = await getDictionary();

  return (
    <div className="min-h-dvh">
      <Sidebar permissions={user.permissions} roles={user.roles} />
      <div className="px-4 pb-28 sm:px-6 lg:pb-12 lg:pl-[17.5rem] lg:pr-8">
        <div className="mx-auto max-w-7xl">
          <Topbar user={user} t={t} />
          <main id="main">{children}</main>
        </div>
      </div>
      <TabBar />
    </div>
  );
}
