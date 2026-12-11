import type { CefrLevel, Skill } from './constants';

/** Shape returned by GET /api/v1/dashboard. Every number is computed from real DB records. */
export interface DashboardResponse {
  user: {
    fullName: string;
    firstName: string;
    currentLevel: CefrLevel | null;
    targetLevel: CefrLevel | null;
    placementCompleted: boolean;
    /** False until the onboarding questions (goal, target, daily words) are answered. */
    onboarded: boolean;
  };
  dailyGoal: {
    goalMinutes: number;
    minutesToday: number;
    completed: boolean;
  };
  streak: {
    current: number;
    longest: number;
    studiedToday: boolean;
  };
  xp: {
    total: number;
    thisWeek: number;
  };
  /** Last 7 days including today, oldest first. */
  weekly: Array<{ date: string; minutes: number; lessons: number; xp: number }>;
  lessons: {
    completed: number;
    totalInPath: number;
  };
  continueLearning: null | {
    lessonId: string;
    lessonTitle: string;
    unitTitle: string;
    unitNumber: number;
    courseTitle: string;
    level: CefrLevel;
    progressPercent: number;
  };
  recommended: Array<{
    lessonId: string;
    title: string;
    skill: Skill;
    estimatedMinutes: number;
    unitTitle: string;
  }>;
  skills: Array<{ skill: Skill; score: number }>;
  dailyVocabulary: {
    goal: number;
    learnedToday: number;
    dueForReview: number;
    preview: Array<{
      id: string;
      word: string;
      ipa: string | null;
      partOfSpeech: string;
      translation: string | null;
    }>;
  };
  upcomingExams: Array<{ id: string; title: string; type: string; scheduledAt: string }>;
  /** True when the user's content comes from rows flagged as demo data. */
  usesDemoContent: boolean;
}
