'use client';

import { useState, useTransition } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { AdminCourseTree, ContentStatusKey } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { setContentStatusAction } from '@/app/(student)/admin/actions';

function StatusToggle({ kind, id, status, canPublish }: { kind: 'lesson' | 'unit'; id: string; status: ContentStatusKey; canPublish: boolean }) {
  const { t } = useI18n();
  const x = t.adminx;
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const published = status === 'PUBLISHED';
  return (
    // Inside <summary>: keep clicks here from opening/closing the unit.
    <span className="flex shrink-0 items-center gap-2" onClick={(e) => e.preventDefault()}>
      <Badge tone={published ? 'success' : 'neutral'}>{x.status[status]}</Badge>
      {canPublish && (
        <Button
          size="sm"
          variant="ghost"
          loading={pending}
          aria-label={`${published ? x.content.unpublish : x.content.publish}`}
          icon={published ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          onClick={() =>
            start(async () => {
              setError(undefined);
              const r = await setContentStatusAction(kind, id, published ? 'DRAFT' : 'PUBLISHED');
              if (!r.ok) setError(r.error);
            })
          }
        >
          <span className="hidden sm:inline">{published ? x.content.unpublish : x.content.publish}</span>
        </Button>
      )}
      {error && (
        <span role="alert" className="text-xs text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </span>
      )}
    </span>
  );
}

export function ContentTree({ courses, canPublish }: { courses: AdminCourseTree[]; canPublish: boolean }) {
  const { t } = useI18n();
  const x = t.adminx.content;
  const types = t.learning.types as Record<string, string>;
  return (
    <div className="mt-6 space-y-5">
      {courses.map((c) => (
        <Card key={c.id} data-testid="course-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">{c.level}</p>
              <h2 className="font-display text-lg font-bold">
                {c.title} {c.isDemo && <Badge>{x.demo}</Badge>}
              </h2>
            </div>
            <Badge tone={c.status === 'PUBLISHED' ? 'success' : 'neutral'}>{t.adminx.status[c.status]}</Badge>
          </div>
          <div className="mt-4 space-y-3">
            {c.units.map((u) => (
              <details key={u.id} className="rounded-xl border border-line" data-testid="unit-row">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-3 py-2.5">
                  <span className="text-xs font-semibold text-ink-faint">{fmt(x.unit, { n: u.number })}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{u.title}</span>
                  <StatusToggle kind="unit" id={u.id} status={u.status} canPublish={canPublish} />
                </summary>
                <ul className="divide-y divide-line border-t border-line">
                  {u.lessons.map((l) => (
                    <li key={l.id} className={cn('flex flex-wrap items-center gap-2 px-3 py-2 text-sm', l.status !== 'PUBLISHED' && 'opacity-70')} data-testid="lesson-row" data-lesson={l.id}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{l.title}</span>
                        <span className="text-[11px] text-ink-faint">
                          {types[l.type === 'STUDENT_BOOK' ? 'READING' : l.type] ?? l.type} · {fmt(x.exercises, { n: l.exercises })}
                        </span>
                      </span>
                      <StatusToggle kind="lesson" id={l.id} status={l.status} canPublish={canPublish} />
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
