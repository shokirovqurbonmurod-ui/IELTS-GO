import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PERMISSIONS, type ReviewDetail } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';
import { FeedbackView } from '@/components/writing/feedback-view';
import { ReviewForm } from '@/components/writing/review-form';

export const metadata: Metadata = { title: 'Review writing' };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission(PERMISSIONS.FEEDBACK_REVIEW);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ t }, d] = await Promise.all([
    getDictionary(),
    apiFetch<ReviewDetail>(`/mentor/reviews/${id}`).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      throw e;
    }),
  ]);
  const r = t.writing.review;
  return (
    <div className="mx-auto max-w-5xl pb-10">
      <LinkButton href="/mentor/reviews" variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
        {r.title}
      </LinkButton>
      <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="brand">{d.level}</Badge>
            <Badge>{t.writing.kinds[d.kind]}</Badge>
          </div>
          <h1 className="mt-2 font-display text-xl font-bold">{d.student}</h1>
          <p className="text-sm text-ink-soft">
            {d.taskTitle} · {tashkentDateTime(d.createdAt)} · {fmt(t.writing.wordCount, { n: d.wordCount, min: d.minWords })}
          </p>
          <p className="mt-3 rounded-xl bg-surface-muted px-4 py-3 text-sm">{d.prompt}</p>
          <div className="mt-6">
            <FeedbackView feedback={d.feedback} kind={d.kind} score={d.score} review={d.review.status === 'PENDING' ? null : d.review} text={d.text} textLabel={r.studentText} />
          </div>
        </Card>
        <ReviewForm id={d.feedbackId} review={d.review} aiScore={d.score} />
      </div>
    </div>
  );
}
