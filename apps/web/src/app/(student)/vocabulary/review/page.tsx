import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReviewQueue } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { Flashcards } from '@/components/study/flashcards';

export const metadata: Metadata = { title: 'Flashcards' };
export const dynamic = 'force-dynamic';

export default async function ReviewPage() {
  const [{ t }, queue] = await Promise.all([getDictionary(), apiFetch<ReviewQueue>('/vocabulary/review')]);
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/vocabulary" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t.study.vocab.title}
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">{t.study.vocab.tabs.review}</h1>
      <Flashcards key={queue.cards.map((c) => c.id).join()} initial={queue} />
    </div>
  );
}
