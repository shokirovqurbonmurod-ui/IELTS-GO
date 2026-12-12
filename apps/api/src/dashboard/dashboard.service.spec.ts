import { DashboardService } from './dashboard.service.js';

/** Unit test with an in-memory fake Prisma: verifies aggregation rules without a database. */
function fakePrisma(overrides: Record<string, unknown> = {}) {
  const empty = async () => [];
  const client = {
    profile: { findUnique: async () => ({ userId: 'u1', fullName: 'Aziza Karimova', timezone: 'Asia/Tashkent', currentLevel: 'A1', targetLevel: 'B1', placementCompletedAt: null, onboardedAt: null, dailyGoalMinutes: 20, dailyWordGoal: 50, locale: 'uz' }) },
    dailyActivity: {
      findMany: async () => [
        { date: new Date('2026-12-10T00:00:00Z'), minutes: 25, lessonsCompleted: 1, xp: 30, wordsLearned: 10 },
        { date: new Date('2026-12-11T00:00:00Z'), minutes: 12, lessonsCompleted: 0, xp: 10, wordsLearned: 4 },
      ],
    },
    xpEvent: { aggregate: async () => ({ _sum: { amount: 40 } }) },
    enrollment: { findMany: empty },
    skillScore: { findMany: async () => [{ skill: 'GRAMMAR', score: 60 }] },
    lessonProgress: { count: async () => 0, findFirst: async () => null },
    lesson: { findMany: empty },
    studentWord: { count: async () => 3 },
    vocabularyWord: { findMany: empty },
    examSchedule: { findMany: empty },
    streakFreezeUse: { findMany: empty },
    ...overrides,
  };
  return { client } as never;
}

describe('DashboardService', () => {
  it('aggregates goal, streak, weekly chart and skills from records', async () => {
    const gamification = { sync: async () => [] };
    const svc = new DashboardService(fakePrisma(), gamification as never);
    const d = await svc.getForUser('u1', new Date('2026-12-11T10:00:00Z'));
    expect(d.user.firstName).toBe('Aziza');
    expect(d.dailyGoal).toEqual({ goalMinutes: 20, minutesToday: 12, completed: false });
    expect(d.streak).toEqual({ current: 2, longest: 2, studiedToday: true });
    expect(d.weekly).toHaveLength(7);
    expect(d.weekly.at(-1)).toEqual({ date: '2026-12-11', minutes: 12, lessons: 0, xp: 10 });
    expect(d.xp).toEqual({ total: 40, thisWeek: 40 });
    expect(d.skills.find((s) => s.skill === 'GRAMMAR')?.score).toBe(60);
    expect(d.skills.find((s) => s.skill === 'SPEAKING')?.score).toBe(0);
    expect(d.dailyVocabulary).toMatchObject({ goal: 50, learnedToday: 4, dueForReview: 3 });
    expect(d.continueLearning).toBeNull();
  });
});
