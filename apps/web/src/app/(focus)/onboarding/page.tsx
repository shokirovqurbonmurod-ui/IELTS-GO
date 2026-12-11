import type { Metadata } from 'next';
import type { CefrLevel, LearningGoal } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard';

export const metadata: Metadata = { title: 'Onboarding' };

interface Profile {
  learningGoal: LearningGoal | null;
  targetLevel: CefrLevel | null;
  targetIeltsBand: number | null;
  dailyWordGoal: number;
  dailyGoalMinutes: number;
}

export default async function OnboardingPage() {
  const p = await apiFetch<Profile>('/users/me/profile');
  return (
    <OnboardingWizard
      initial={{
        goal: p.learningGoal ?? undefined,
        targetLevel: p.targetLevel ?? undefined,
        targetIeltsBand: p.targetIeltsBand ?? 6.5,
        dailyWordGoal: p.dailyWordGoal,
        dailyGoalMinutes: p.dailyGoalMinutes,
      }}
    />
  );
}
