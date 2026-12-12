import { z } from 'zod';
import { CEFR_LEVELS, type CefrLevel } from './constants';

/* --------------------------------- Writing studio --------------------------------- */

export const WRITING_KINDS = ['SENTENCE', 'PARAGRAPH', 'EMAIL', 'ESSAY', 'IELTS_TASK1', 'IELTS_TASK2'] as const;
export type WritingKind = (typeof WRITING_KINDS)[number];
export const isIeltsWriting = (k: string) => k === 'IELTS_TASK1' || k === 'IELTS_TASK2';
export const WRITING_MAX = 12000;

export const writingQuerySchema = z.object({
  kind: z.enum(WRITING_KINDS).optional(),
  level: z.enum(CEFR_LEVELS).optional(),
});
export type WritingQuery = z.infer<typeof writingQuerySchema>;

export const writingDraftSchema = z.object({ text: z.string().max(WRITING_MAX, 'writing.tooLong') });
export type WritingDraftDto = z.infer<typeof writingDraftSchema>;

export const writingSubmitSchema = z.object({
  text: z.string().trim().min(1, 'writing.empty').max(WRITING_MAX, 'writing.tooLong'),
  /** Seconds spent writing (for the learner's own stats). */
  seconds: z.number().int().min(0).max(4 * 3600).default(0),
  feedback: z.boolean().default(true),
});
export type WritingSubmitDto = z.input<typeof writingSubmitSchema>;

/** Data for IELTS Task 1 visuals, drawn by the browser (no images needed). */
export interface WritingChart {
  type: 'bar' | 'line' | 'table' | 'pie';
  title: string;
  unit: string;
  labels: string[];
  series: { name: string; values: number[] }[];
}

export interface WritingTaskView {
  id: string;
  title: string;
  prompt: string;
  kind: WritingKind;
  level: CefrLevel;
  minWords: number;
  timeLimitMin: number | null;
  chart: WritingChart | null;
  tips: string[];
  attempts: number;
  best: number | null;
}

export interface WritingTaskDetail extends WritingTaskView {
  draft: { text: string; updatedAt: string } | null;
}

export interface WritingMetrics {
  words: number;
  sentences: number;
  paragraphs: number;
  avgSentence: number;
  uniqueWords: number;
  variety: number;
  longWords: number;
  linkers: number;
}

export const WRITING_CRITERIA = ['task', 'coherence', 'vocabulary', 'grammar'] as const;
export type WritingCriterion = (typeof WRITING_CRITERIA)[number];

export interface WritingFeedback {
  summary: string;
  band: number | null;
  cefr: CefrLevel | null;
  criteria: { key: WritingCriterion; score: number; comment: string }[];
  corrections: { original: string; corrected: string; why: string }[];
  vocabulary: { basic: string; better: string; example: string }[];
  improved: string;
}

export const REVIEW_STATUSES = ['PENDING', 'APPROVED', 'ADJUSTED', 'REJECTED'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface TeacherReview {
  status: ReviewStatus;
  adjustedScore: number | null;
  note: string | null;
  reviewer: string | null;
  reviewedAt: string | null;
}

export interface WritingSubmissionView {
  id: string;
  taskId: string;
  taskTitle: string;
  kind: WritingKind;
  level: CefrLevel;
  minWords: number;
  text: string;
  wordCount: number;
  submittedAt: string;
  metrics: WritingMetrics;
  feedback: WritingFeedback | null;
  /** AI estimate, replaced by the teacher's score when adjusted. */
  score: number | null;
  review: TeacherReview | null;
  feedbackNote: 'unavailable' | 'limit' | 'skipped' | 'failed' | null;
  xp: number;
}

/* --------------------------------- Teacher review --------------------------------- */

export const feedbackReviewSchema = z
  .object({
    status: z.enum(['APPROVED', 'ADJUSTED', 'REJECTED']),
    adjustedScore: z.number().min(0).max(9).multipleOf(0.5, 'review.score').nullable().default(null),
    note: z.string().trim().max(1000, 'review.note').default(''),
  })
  .refine((v) => v.status !== 'ADJUSTED' || v.adjustedScore != null, { message: 'review.score', path: ['adjustedScore'] });
export type FeedbackReviewDto = z.input<typeof feedbackReviewSchema>;

export interface ReviewQueueItem {
  feedbackId: string;
  submissionId: string;
  student: string;
  taskTitle: string;
  kind: WritingKind;
  level: CefrLevel;
  wordCount: number;
  minWords: number;
  score: number | null;
  status: ReviewStatus;
  createdAt: string;
}

export interface ReviewDetail extends ReviewQueueItem {
  prompt: string;
  text: string;
  feedback: WritingFeedback;
  review: TeacherReview;
}

/* --------------------------------- Metrics --------------------------------- */

const LINKERS = [
  'however', 'moreover', 'furthermore', 'therefore', 'although', 'because', 'while', 'whereas', 'firstly', 'secondly', 'finally',
  'in addition', 'for example', 'for instance', 'on the other hand', 'as a result', 'in conclusion', 'to sum up', 'overall', 'in contrast', 'nevertheless', 'consequently', 'such as',
];

export function writingMetrics(text: string): WritingMetrics {
  const clean = text.replace(/\r/g, '');
  const tokens = clean.toLowerCase().match(/[a-z]+(?:['’][a-z]+)*/g) ?? [];
  const words = tokens.length;
  const sentences = clean.split(/[.!?]+(?:\s|$)/).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s)).length;
  const paragraphs = clean.split(/\n\s*\n/).filter((p) => /[a-z]/i.test(p)).length;
  const uniqueWords = new Set(tokens).size;
  const lower = ' ' + tokens.join(' ') + ' ';
  const linkers = LINKERS.reduce((n, l) => n + (lower.split(` ${l} `).length - 1), 0);
  return {
    words,
    sentences,
    paragraphs,
    avgSentence: sentences ? Math.round((words / sentences) * 10) / 10 : 0,
    uniqueWords,
    variety: words ? Math.round((uniqueWords / words) * 100) / 100 : 0,
    longWords: tokens.filter((w) => w.length >= 7).length,
    linkers,
  };
}
