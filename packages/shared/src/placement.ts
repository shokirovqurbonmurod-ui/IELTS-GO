import { z } from 'zod';
import { CEFR_LEVELS, DAILY_GOAL_OPTIONS, type CefrLevel, type Skill } from './constants';

/* ------------------------------------------------------------------ */
/* Onboarding                                                          */
/* ------------------------------------------------------------------ */

export const LEARNING_GOALS = ['IELTS', 'GENERAL', 'CEFR_EXAM', 'CAMBRIDGE', 'STUDY_WORK'] as const;
export type LearningGoal = (typeof LEARNING_GOALS)[number];

export const DAILY_WORDS_MIN = 10;
export const DAILY_WORDS_MAX = 100;
export const DAILY_WORDS_DEFAULT = 50;
export const IELTS_TARGET_BANDS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9] as const;

export const onboardingSchema = z
  .object({
    goal: z.enum(LEARNING_GOALS, { error: 'goal.required' }),
    targetLevel: z.enum(CEFR_LEVELS, { error: 'targetLevel.required' }),
    targetIeltsBand: z
      .number()
      .refine((v) => (IELTS_TARGET_BANDS as readonly number[]).includes(v), 'ieltsBand.invalid')
      .nullable()
      .optional(),
    dailyWordGoal: z
      .number({ error: 'dailyWords.invalid' })
      .int('dailyWords.invalid')
      .min(DAILY_WORDS_MIN, 'dailyWords.invalid')
      .max(DAILY_WORDS_MAX, 'dailyWords.invalid'),
    dailyGoalMinutes: z
      .number()
      .int()
      .refine((v) => (DAILY_GOAL_OPTIONS as readonly number[]).includes(v), 'dailyGoal.invalid'),
  })
  .refine((o) => o.goal !== 'IELTS' || o.targetIeltsBand != null, {
    message: 'ieltsBand.required',
    path: ['targetIeltsBand'],
  });
export type OnboardingDto = z.output<typeof onboardingSchema>;

/* ------------------------------------------------------------------ */
/* Placement test                                                      */
/* ------------------------------------------------------------------ */

/**
 * Staged placement test: one block of questions per CEFR level, from A1 upwards.
 * A block is passed with PLACEMENT_PASS_MARK correct answers; the test stops at
 * the first failed block. The result is an ESTIMATE, never an official certificate.
 */
export const PLACEMENT_EXAM_SLUG = 'placement-v1';
export const PLACEMENT_BLOCK_SIZE = 6;
export const PLACEMENT_PASS_MARK = 4;
export const PLACEMENT_TIME_LIMIT_MIN = 40;

export interface PlacementBlockScore {
  level: CefrLevel;
  correct: number;
  total: number;
}

export function isBlockPassed(b: Pick<PlacementBlockScore, 'correct' | 'total'>): boolean {
  // Scales the pass mark if a level ever has fewer questions than a full block.
  return b.total > 0 && b.correct / b.total >= PLACEMENT_PASS_MARK / PLACEMENT_BLOCK_SIZE;
}

/** Next level to test, or null when the test is over. */
export function nextPlacementLevel(blocks: PlacementBlockScore[]): CefrLevel | null {
  if (blocks.length === 0) return CEFR_LEVELS[0];
  const last = blocks[blocks.length - 1]!;
  if (!isBlockPassed(last)) return null;
  const idx = CEFR_LEVELS.indexOf(last.level);
  return CEFR_LEVELS[idx + 1] ?? null;
}

export interface PlacementEstimate {
  /** Highest level whose block (and every block below it) was passed; A1 if none. */
  level: CefrLevel;
  /** True when not even the A1 block was passed — start from the very beginning. */
  starter: boolean;
  /** 0–100: how close the learner is to the next level (score on the first failed block). */
  nextLevelProgressPct: number;
  correct: number;
  total: number;
}

export function estimatePlacement(blocks: PlacementBlockScore[]): PlacementEstimate {
  let level: CefrLevel = 'A1';
  let starter = true;
  let nextLevelProgressPct = 0;
  for (const b of blocks) {
    if (isBlockPassed(b)) {
      level = b.level;
      starter = false;
      nextLevelProgressPct = 0;
    } else {
      nextLevelProgressPct = b.total ? Math.round((b.correct / b.total) * 100) : 0;
      break;
    }
  }
  if (!starter && level === CEFR_LEVELS[CEFR_LEVELS.length - 1]) nextLevelProgressPct = 100;
  const correct = blocks.reduce((s, b) => s + b.correct, 0);
  const total = blocks.reduce((s, b) => s + b.total, 0);
  return { level, starter, nextLevelProgressPct, correct, total };
}

export const placementBlockSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.uuid(),
        /** null = "I don't know" (counts as wrong, but avoids random guessing). */
        optionId: z.uuid().nullable(),
      }),
    )
    .min(1)
    .max(PLACEMENT_BLOCK_SIZE),
});
export type PlacementBlockDto = z.output<typeof placementBlockSchema>;

export interface PlacementQuestion {
  id: string;
  prompt: string;
  /** Short reading text shown above the question, when the item has one. */
  passage: string | null;
  skill: Skill;
  options: { id: string; text: string }[];
}

export interface PlacementResult {
  attemptId: string;
  estimate: PlacementEstimate;
  blocks: PlacementBlockScore[];
  completedAt: string;
}

export type PlacementState =
  | { status: 'not_started' }
  | {
      status: 'in_progress';
      attemptId: string;
      level: CefrLevel;
      blockIndex: number;
      totalBlocks: number;
      deadlineAt: string;
      questions: PlacementQuestion[];
    }
  | { status: 'done'; result: PlacementResult };
