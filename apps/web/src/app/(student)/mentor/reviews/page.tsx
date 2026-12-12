import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, ClipboardCheck } from 'lucide-react';
import { PERMISSIONS, REVIEW_STATUSES, type ReviewQueueItem } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge, EmptyState } from '@/components/ui/misc';

export const metadata: Metadata = { title: 'Writing reviews' };

const TABS = [...REVIEW_STATUSES, 'ALL'] as const;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission(PERMISSIONS.FEEDBACK_REVIEW);
  const sp = await searchParams;
  const status = TABS.find((x) => x === sp.status) ?? 'PENDING';
  const [{ t }, items] = await Promise.all([getDictionary(), apiFetch<ReviewQueueItem[]>(`/mentor/reviews?status=${status}`)]);
  const r = t.writing.review;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{r.title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-soft">{r.subtitle}</p>
      <nav className="mt-5 flex flex-wrap gap-2" aria-label={r.title}>
        {TABS.map((s) => (
          <Link
            key={s}
            href={`/mentor/reviews${s === 'PENDING' ? '' : `?status=${s}`}`}
            aria-current={status === s ? 'page' : undefined}
            className={cn('rounded-full border px-3.5 py-1.5 text-sm font-medium', status === s ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft hover:text-ink')}
          >
            {s === 'ALL' ? r.all : r.statuses[s]}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<ClipboardCheck className="size-6" />} title={status === 'PENDING' ? r.emptyPending : r.empty} text={r.emptyText} />
        </div>
      ) : (
        <ul className="mt-6 space-y-3" data-testid="review-list">
          {items.map((i) => (
            <li key={i.feedbackId}>
              <Link href={`/mentor/reviews/${i.feedbackId}`} className="block">
                <Card className="flex items-center gap-4 p-4 transition-colors hover:border-brand">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{i.student}</p>
                    <p className="truncate text-sm text-ink-soft">
                      {i.taskTitle} · {t.writing.kinds[i.kind]} · {fmt(t.writing.wordCount, { n: i.wordCount, min: i.minWords })}
                    </p>
                    <p className="text-xs text-ink-faint">{tashkentDateTime(i.createdAt)}</p>
                  </div>
                  {i.score != null && <Badge tone="brand">{i.score}</Badge>}
                  <Badge tone={i.status === 'PENDING' ? 'warning' : i.status === 'REJECTED' ? 'neutral' : 'success'}>{r.statuses[i.status]}</Badge>
                  <ChevronRight className="size-5 shrink-0 text-ink-faint" aria-hidden />
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
