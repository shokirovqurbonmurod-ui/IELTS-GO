import type { Metadata } from 'next';
import type { MyClass } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { MyGroups } from '@/components/classes/my-groups';

export const metadata: Metadata = { title: 'My groups' };

export default async function GroupsPage() {
  const [{ t }, classes] = await Promise.all([getDictionary(), apiFetch<MyClass[]>('/classes/mine')]);
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.classes.groups.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.classes.groups.subtitle}</p>
      <MyGroups classes={classes} />
    </div>
  );
}
