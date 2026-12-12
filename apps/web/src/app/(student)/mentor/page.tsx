import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { PERMISSIONS, type ClassSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { scheduleText } from '@/components/classes/schedule';
import { NewClass } from '@/components/classes/new-class';

export const metadata: Metadata = { title: 'Mentor panel' };

export default async function MentorPage() {
  await requirePermission(PERMISSIONS.CLASS_MANAGE);
  const [{ t }, classes] = await Promise.all([getDictionary(), apiFetch<ClassSummary[]>('/mentor/classes')]);
  const m = t.classes.mentor;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{m.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{m.subtitle}</p>
      <NewClass />
      {classes.length === 0 ? (
        <p className="mt-6 text-center text-sm text-ink-faint">{m.empty}</p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2" data-testid="class-list">
          {classes.map((c) => (
            <li key={c.id}>
              <Link href={`/mentor/${c.id}`} className="block">
                <Card className={`h-full transition-colors hover:border-brand ${c.archived ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">{c.level ?? ''}</p>
                      <h2 className="truncate font-display text-lg font-bold">{c.name}</h2>
                    </div>
                    <ChevronRight className="mt-1 size-5 shrink-0 text-ink-faint" aria-hidden />
                  </div>
                  <p className="mt-1 text-sm text-ink-soft">{scheduleText(t, c.scheduleDays, c.scheduleTime, c.durationMin)}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge tone="brand">{fmt(m.members, { n: c.memberCount })}</Badge>
                    {c.openAssignments > 0 && <Badge tone="warning">{fmt(m.open, { n: c.openAssignments })}</Badge>}
                    {c.archived ? <Badge>{m.archived}</Badge> : <Badge>{m.code}: <span className="font-mono">{c.joinCode}</span></Badge>}
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
