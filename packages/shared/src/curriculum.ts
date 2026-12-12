import { z } from 'zod';
import type { CefrLevel, Skill } from './constants';

/** Lesson order inside every unit (agreed in PRODUCT_DECISIONS.md). */
export const LESSON_SEQUENCE = ['VOCABULARY', 'GRAMMAR', 'READING', 'LISTENING', 'SPEAKING', 'WRITING', 'WORKBOOK', 'REVIEW'] as const;
export type LessonKind = (typeof LESSON_SEQUENCE)[number];

export const DEFAULT_UNIT_PASS_SCORE = 70;

export interface I18nText {
  en: string;
  uz: string;
  ru: string;
}

/** Content blocks stored in lesson_contents.body (block_type = type). */
export const WORD_POS = ['NOUN', 'VERB', 'ADJECTIVE', 'ADVERB', 'PRONOUN', 'PREPOSITION', 'CONJUNCTION', 'DETERMINER', 'INTERJECTION', 'PHRASE', 'PHRASAL_VERB', 'IDIOM'] as const;
export type WordPos = (typeof WORD_POS)[number];

export type LessonBlock =
  | { type: 'intro'; text: I18nText }
  | { type: 'tip'; text: I18nText }
  | { type: 'vocab'; words: { en: string; pos?: WordPos; ipa?: string; uz: string; ru: string; example: string }[] }
  | {
      type: 'grammar';
      title: string;
      explanation: I18nText;
      rules: { form: string; example: string }[];
      mistakes?: { wrong: string; right: string; why: I18nText }[];
    }
  | { type: 'reading'; title: string; text: string }
  /** Original script read aloud by the browser's speech synthesis (no licensed audio needed). */
  | { type: 'listening'; title: string; script: string }
  | { type: 'speaking'; prompts: string[]; model: string }
  | { type: 'writing'; task: string; minWords: number; model: string };

export const CLIENT_QUESTION_TYPES = ['MULTIPLE_CHOICE', 'TRUE_FALSE_NOT_GIVEN', 'GAP_FILL', 'ORDERING', 'OPEN_WRITING', 'SPEAKING_RESPONSE'] as const;
export type ClientQuestionType = (typeof CLIENT_QUESTION_TYPES)[number];

/** A question as the learner sees it — never contains the answer. */
export interface ClientQuestion {
  id: string;
  type: ClientQuestionType;
  prompt: string;
  options?: { id: string; text: string }[];
  /** ORDERING: shuffled words to arrange. */
  tokens?: string[];
  /** OPEN_WRITING: minimum number of words. */
  minWords?: number;
}

export interface ExerciseResultItem {
  questionId: string;
  /** null = not auto-gradable beyond completion. */
  correct: boolean;
  /** The expected answer, revealed only after submitting. */
  expected?: string;
  explanation?: I18nText;
}

export interface ExerciseResult {
  exerciseId: string;
  correct: number;
  total: number;
  scorePct: number;
  items: ExerciseResultItem[];
}

export interface LessonExerciseView {
  id: string;
  title: string;
  instructions: string | null;
  questions: ClientQuestion[];
  best: { scorePct: number } | null;
}

export interface LessonView {
  id: string;
  title: string;
  type: LessonKind;
  skill: Skill;
  objective: string | null;
  estimatedMinutes: number;
  xpReward: number;
  isUnitTest: boolean;
  unit: { id: string; number: number; title: string; passScore: number };
  course: { slug: string; title: string; level: CefrLevel };
  blocks: LessonBlock[];
  exercises: LessonExerciseView[];
  progress: { completed: boolean; score: number | null };
  nextLessonId: string | null;
}

export interface CompleteLessonResult {
  completed: boolean;
  /** Unit test only: false when the score is below the pass mark. */
  passed: boolean;
  score: number;
  passScore: number | null;
  xpAwarded: number;
  unitPassed: boolean;
  nextLessonId: string | null;
  /** Keys of badges earned by this completion. */
  achievements: string[];
}

export interface PathLesson {
  id: string;
  title: string;
  type: LessonKind;
  skill: Skill;
  estimatedMinutes: number;
  locked: boolean;
  completed: boolean;
  score: number | null;
}
export interface PathUnit {
  id: string;
  number: number;
  title: string;
  description: string | null;
  passScore: number;
  locked: boolean;
  /** Part of a paid plan: the learner is on Free and online payment is live. */
  requiresPlan: boolean;
  passed: boolean;
  lessons: PathLesson[];
}
export interface PathCourse {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  level: CefrLevel;
  locked: boolean;
  completed: boolean;
  units: PathUnit[];
}
export interface LearningPathResponse {
  currentLevel: CefrLevel | null;
  courses: PathCourse[];
}

export const exerciseAttemptSchema = z.object({
  answers: z
    .array(z.object({ questionId: z.uuid(), value: z.string().max(5000).nullable() }))
    .min(1)
    .max(60),
  durationSec: z.number().int().min(0).max(7200).optional(),
});
export type ExerciseAttemptDto = z.output<typeof exerciseAttemptSchema>;

export const completeLessonSchema = z.object({
  timeSpentSec: z.number().int().min(0).max(4 * 3600),
});
export type CompleteLessonDto = z.output<typeof completeLessonSchema>;

/** Lenient comparison for typed answers: case, spacing, curly quotes and final punctuation. */
export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*([.,!?;:])\s*$/g, '')
    .trim();
}

export function countWords(s: string): number {
  return s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/* ------------------------------------------------------------------ */
/* Unlock rules (pure, shared by API and tests)                        */
/* ------------------------------------------------------------------ */

export interface UnlockLessonInput {
  id: string;
  isUnitTest: boolean;
  completed: boolean;
}
export interface UnlockUnitInput {
  id: string;
  lessons: UnlockLessonInput[];
}

/**
 * - Unit 1 of an open course is open; unit N opens when unit N-1 is passed.
 * - A unit is passed when its unit test is completed (score ≥ pass mark),
 *   or — if it has no test — when every lesson is completed.
 * - Inside an open unit, lessons open one after another.
 */
export function computeUnlocks(courseOpen: boolean, units: UnlockUnitInput[]) {
  const unitState = new Map<string, { locked: boolean; passed: boolean }>();
  const lessonLocked = new Map<string, boolean>();
  let prevPassed = true;
  for (const u of units) {
    const locked = !courseOpen || !prevPassed;
    const test = u.lessons.find((l) => l.isUnitTest);
    const passed = test ? test.completed : u.lessons.length > 0 && u.lessons.every((l) => l.completed);
    unitState.set(u.id, { locked, passed });
    let prevDone = true;
    for (const l of u.lessons) {
      lessonLocked.set(l.id, locked || !prevDone);
      prevDone = l.completed;
    }
    prevPassed = passed;
  }
  const courseCompleted = units.length > 0 && units.every((u) => unitState.get(u.id)!.passed);
  return { unitState, lessonLocked, courseCompleted };
}
