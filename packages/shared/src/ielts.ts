import { z } from 'zod';

/**
 * Full IELTS-format mock tests. Band scores are estimates from the publicly known
 * raw-score ranges; they are never presented as official IELTS results.
 */

/** Seconds candidates get at the end of the listening test to check their answers (computer-delivered format). */
export const IELTS_LISTENING_REVIEW_SEC = 120;

/** Raw listening score (0–40) → estimated band, from the widely published conversion ranges. */
const LISTENING_BANDS: [number, number][] = [
  [39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1],
];

export function listeningBand(raw: number, total = 40): number {
  // Tests with a different length are scaled to 40 first.
  const r = Math.round((raw / Math.max(1, total)) * 40);
  return LISTENING_BANDS.find(([min]) => r >= min)?.[1] ?? 0;
}

export type MockGroupKind = 'form' | 'notes' | 'sentence' | 'mc' | 'match';

export interface MockGroupView {
  from: number;
  to: number;
  kind: MockGroupKind;
  instructions: string;
  title?: string;
  maxWords?: number;
  letters?: { letter: string; text: string }[];
}

export interface MockQuestionView {
  id: string;
  n: number;
  kind: 'gap' | 'mc' | 'match';
  prompt: string;
  /** Multiple choice / matching: options in their fixed exam order. */
  options?: { id: string; letter: string; text: string }[];
  maxWords?: number;
}

export interface MockPartView {
  number: number;
  title: string;
  /** Seconds to read the questions before the recording. */
  preview: number;
  /** Script for the browser's speech engine. The UI never shows it before the test is submitted. */
  lines: { speaker: string; text: string }[];
  groups: MockGroupView[];
  questions: MockQuestionView[];
}

export interface MockTestSummary {
  slug: string;
  title: string;
  parts: number;
  questions: number;
  attempts: number;
  bestBand: number | null;
  last: { band: number; raw: number; at: string } | null;
  inProgress: boolean;
}

export interface MockSession {
  attemptId: string;
  slug: string;
  title: string;
  startedAt: string;
  deadlineAt: string;
  parts: MockPartView[];
}

export const mockSubmitSchema = z.object({
  answers: z.array(z.object({ questionId: z.string().uuid(), value: z.string().max(200).nullable() })).max(60),
});
export type MockSubmitDto = z.infer<typeof mockSubmitSchema>;

export interface MockResultItem {
  questionId: string;
  n: number;
  part: number;
  prompt: string;
  given: string | null;
  correct: boolean;
  expected: string;
  /** Set when the answer was right but longer than the word limit. */
  tooLong?: boolean;
}

export interface MockResult {
  attemptId: string;
  slug: string;
  title: string;
  raw: number;
  total: number;
  band: number;
  submittedAt: string;
  parts: { number: number; title: string; correct: number; total: number }[];
  types: { kind: 'gap' | 'mc' | 'match'; correct: number; total: number }[];
  items: MockResultItem[];
  transcript: { number: number; lines: { speaker: string; text: string }[] }[];
  xp: number;
}
