import { z } from 'zod';
import { CEFR_LEVELS, type CefrLevel } from './constants';
import type { ClientQuestion, ExerciseResult } from './curriculum';

/* ------------------------------ Reading & listening practice ------------------------------ */

export const PRACTICE_KINDS = ['reading', 'listening'] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

export const practiceQuerySchema = z.object({ level: z.enum(CEFR_LEVELS).optional(), ielts: z.enum(['1']).optional() });
export type PracticeQuery = z.infer<typeof practiceQuerySchema>;

export interface PracticeSummary {
  id: string;
  kind: PracticeKind;
  title: string;
  level: CefrLevel;
  ielts: boolean;
  questions: number;
  /** Reading: suggested minutes. */
  minutes: number | null;
  wordCount: number | null;
  /** Listening: plays allowed (null = unlimited). */
  maxPlays: number | null;
  attempts: number;
  best: number | null;
}

export interface PracticeView extends PracticeSummary {
  exerciseId: string;
  /** Reading: the passage. */
  body: string | null;
  /**
   * Listening: the script the browser reads aloud. It is shown to the learner only after checking answers.
   */
  script: string | null;
  questionList: ClientQuestion[];
}

export interface PracticeResult extends ExerciseResult {
  xp: number;
}
