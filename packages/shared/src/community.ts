import { z } from 'zod';
import { CEFR_LEVELS, type CefrLevel } from './constants';
import { meetingUrlSchema } from './classes';
import type { ClientQuestion, ExerciseResultItem } from './curriculum';

/* ------------------------------ Speaking clubs ------------------------------ */

export const clubSchema = z.object({
  title: z.string().trim().min(3, 'club.title').max(120, 'club.title'),
  topic: z.string().trim().min(3, 'club.topic').max(200, 'club.topic'),
  description: z.string().trim().max(1000).nullable().optional().transform((v) => v || null),
  level: z.enum(CEFR_LEVELS).nullable().optional().transform((v) => v ?? null),
  prompts: z.array(z.string().trim().min(3).max(200)).max(10, 'club.prompts').default([]),
  startsAt: z.iso.datetime({ offset: true, message: 'club.startsAt' }),
  durationMin: z.number().int().min(15, 'club.duration').max(180, 'club.duration').default(60),
  meetingUrl: meetingUrlSchema,
  capacity: z.number().int().min(2, 'club.capacity').max(50, 'club.capacity').default(12),
});
export type ClubDto = z.input<typeof clubSchema>;
export const clubQuerySchema = z.object({
  level: z.enum(CEFR_LEVELS).optional(),
  scope: z.enum(['upcoming', 'mine', 'hosting', 'past']).default('upcoming'),
});
export type ClubQuery = z.infer<typeof clubQuerySchema>;
/** How far ahead a club can be scheduled. */
export const CLUB_MAX_DAYS_AHEAD = 60;

export interface ClubView {
  id: string;
  title: string;
  topic: string;
  description: string | null;
  level: CefrLevel | null;
  prompts: string[];
  startsAt: string;
  durationMin: number;
  capacity: number;
  going: number;
  joined: boolean;
  isHost: boolean;
  host: string;
  /** Only for members and the host. */
  meetingUrl: string | null;
  cancelled: boolean;
  /** Only for the host. */
  attendees: string[] | null;
}

/* ------------------------------ Test centre ------------------------------ */

export const examSubmitSchema = z.object({
  answers: z.array(z.object({ questionId: z.uuid(), value: z.string().max(2000).nullable() })).max(100),
});
export type ExamSubmitDto = z.infer<typeof examSubmitSchema>;

export interface ExamSummary {
  slug: string;
  title: string;
  description: string | null;
  level: CefrLevel | null;
  timeLimitMin: number;
  questionCount: number;
  passScorePct: number;
  attempts: number;
  best: number | null;
  last: { scorePct: number; passed: boolean; at: string } | null;
  inProgress: boolean;
}
export interface ExamSession {
  attemptId: string;
  slug: string;
  title: string;
  deadlineAt: string;
  questions: ClientQuestion[];
}
export interface ExamResult {
  attemptId: string;
  scorePct: number;
  correct: number;
  total: number;
  passed: boolean;
  passScorePct: number;
  xp: number;
  skills: { skill: string; correct: number; total: number }[];
  items: (ExerciseResultItem & { prompt: string })[];
}
