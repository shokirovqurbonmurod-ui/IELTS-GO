import type { Metadata } from 'next';
import type { GamificationSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { RewardsBoard } from '@/components/gamification/rewards-board';

export const metadata: Metadata = { title: 'Rewards' };

export default async function AchievementsPage() {
  const [{ t }, data] = await Promise.all([getDictionary(), apiFetch<GamificationSummary>('/gamification')]);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.gamification.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.gamification.subtitle}</p>
      <RewardsBoard data={data} />
    </div>
  );
}
