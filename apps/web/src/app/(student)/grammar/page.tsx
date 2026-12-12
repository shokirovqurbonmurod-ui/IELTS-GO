import type { Metadata } from 'next';
import type { GrammarTopicSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { GrammarIndex } from '@/components/study/grammar-index';

export const metadata: Metadata = { title: 'Grammar' };

export default async function GrammarPage() {
  const [{ t }, topics] = await Promise.all([getDictionary(), apiFetch<GrammarTopicSummary[]>('/grammar')]);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.study.grammar.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.study.grammar.subtitle}</p>
      <GrammarIndex topics={topics} />
    </div>
  );
}
