import type { Metadata } from 'next';
import { PERMISSIONS, type LessonAnalyticsRow } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';
import { PageTitle } from '@/components/admin/bars';

export const metadata: Metadata = { title: 'Lesson stats' };

export default async function LessonStatsPage() {
  await requirePermission(PERMISSIONS.ANALYTICS_VIEW);
  const [{ t }, rows] = await Promise.all([getDictionary(), apiFetch<LessonAnalyticsRow[]>('/admin/analytics/lessons')]);
  const x = t.adminx.lessons;
  const types = t.learning.types as Record<string, string>;
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <Card className="mt-6 overflow-x-auto p-0">
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{x.empty}</p>
        ) : (
          <table className="w-full min-w-[760px] text-sm" data-testid="lesson-stats">
            <thead className="text-left text-xs uppercase tracking-wide text-ink-faint">
              <tr className="border-b border-line">
                <th className="px-4 py-3 font-semibold">{x.lesson}</th>
                <th className="px-4 py-3 text-right font-semibold">{x.started}</th>
                <th className="px-4 py-3 text-right font-semibold">{x.completed}</th>
                <th className="px-4 py-3 font-semibold">{x.rate}</th>
                <th className="px-4 py-3 text-right font-semibold">{x.avg}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => {
                const rate = r.started ? Math.round((r.completed / r.started) * 100) : 0;
                return (
                  <tr key={r.id} className={r.status !== 'PUBLISHED' ? 'opacity-60' : undefined}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{r.title}</p>
                      <p className="text-xs text-ink-faint">
                        {r.level} · {fmt(t.adminx.content.unit, { n: r.unit })} · {types[r.type === 'STUDENT_BOOK' ? 'READING' : r.type] ?? r.type}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.started}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.completed}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-surface-muted">
                          <div className="h-full rounded-full bg-success" style={{ width: `${rate}%` }} />
                        </div>
                        <span className="text-xs tabular-nums text-ink-soft">{r.started ? `${rate}%` : '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.avgScore == null ? '—' : `${r.avgScore}%`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
