import { z } from 'zod';
import { CEFR_LEVELS, type CefrLevel } from './constants';
import type { I18nText } from './curriculum';
import { scheduleReview, type SrsGrade, type SrsState } from './srs';

/* ------------------------------ Vocabulary (SRS) ------------------------------ */

export const REVIEW_GRADES = ['again', 'hard', 'good', 'easy'] as const;
export type ReviewGrade = (typeof REVIEW_GRADES)[number];
export const reviewSchema = z.object({ wordId: z.uuid('vocab.word'), grade: z.enum(REVIEW_GRADES, 'vocab.grade') });
export type ReviewDto = z.infer<typeof reviewSchema>;
export const vocabQuerySchema = z.object({
  level: z.enum(CEFR_LEVELS).optional(),
  filter: z.enum(['all', 'new', 'learning', 'mastered', 'saved']).default('all'),
  q: z.string().trim().max(60).optional(),
});
export type VocabQuery = z.infer<typeof vocabQuerySchema>;

export type WordStatus = 'NEW' | 'LEARNING' | 'REVIEW' | 'MASTERED';
/** Days of interval from which a word counts as mastered. */
export const MASTERED_DAYS = 21;
/** Most new words introduced in one review session. */
export const NEW_WORDS_PER_SESSION = 10;

/** SM-2 step (see srs.ts) plus the learner-facing status and lapse count. */
export function nextSrs(prev: SrsState & { lapses: number }, grade: ReviewGrade): SrsState & { lapses: number; status: WordStatus } {
  const g = REVIEW_GRADES.indexOf(grade) as SrsGrade;
  const next = scheduleReview(prev, g);
  const lapses = prev.lapses + (g === 0 ? 1 : 0);
  const status: WordStatus = g === 0 ? 'LEARNING' : next.intervalDays >= MASTERED_DAYS ? 'MASTERED' : next.repetitions >= 2 ? 'REVIEW' : 'LEARNING';
  // A forgotten card is relearned the same day (the API brings it back in 10 minutes).
  return { ...next, intervalDays: g === 0 ? 0 : Math.min(next.intervalDays, 365), lapses, status };
}

export interface VocabWord {
  id: string;
  lemma: string;
  pos: string;
  ipa: string | null;
  uz: string | null;
  ru: string | null;
  example: string | null;
  level: CefrLevel | null;
  unit: { course: string; number: number; title: string } | null;
  status: WordStatus | null;
  saved: boolean;
  nextReviewAt: string | null;
}
export interface VocabStats {
  total: number;
  started: number;
  mastered: number;
  due: number;
}
export interface VocabList {
  words: VocabWord[];
  stats: VocabStats;
}
export interface ReviewQueue {
  /** Cards to show now: due reviews first, then new words. */
  cards: (VocabWord & { isNew: boolean })[];
  due: number;
}
export interface ReviewResult {
  status: WordStatus;
  nextReviewAt: string;
  intervalDays: number;
  xp: number;
}

/* ------------------------------ Grammar Academy ------------------------------ */

export interface GrammarTopicSummary {
  slug: string;
  title: string;
  summary: string | null;
  level: CefrLevel;
  lesson: { id: string; title: string; unit: number; completed: boolean } | null;
}
export interface GrammarTopicDetail extends GrammarTopicSummary {
  explanation: I18nText;
  rules: { form: string; example?: string; note?: string }[];
  mistakes: { wrong: string; right: string; why: I18nText }[];
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

/* ------------------------------ Progress ------------------------------ */

export interface ProgressReport {
  totals: { xp: number; minutes: number; lessons: number; studyDays: number; words: number; mastered: number };
  /** Last 28 days, oldest first (learner's timezone). */
  days: { date: string; xp: number; minutes: number; lessons: number }[];
  skills: { skill: string; score: number; samples: number }[];
  courses: { slug: string; title: string; level: CefrLevel; done: number; total: number; avgScore: number | null }[];
  recent: { lessonId: string; title: string; type: string; score: number | null; completedAt: string }[];
  placement: { level: CefrLevel; date: string } | null;
}
