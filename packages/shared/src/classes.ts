import { z } from 'zod';
import { CEFR_LEVELS } from './constants';

/* ------------------------------ classes (groups) ------------------------------ */

const MEETING_HOSTS = ['zoom.us', 'meet.google.com', 'teams.microsoft.com', 'teams.live.com'];

/** https link to Zoom / Google Meet / Teams only: no other sites, no javascript: or http: links. */
export const meetingUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === 'https:' && MEETING_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
    } catch {
      return false;
    }
  }, 'class.meetingUrl');

export const classSchema = z.object({
  name: z.string().trim().min(2, 'class.name').max(120),
  level: z.enum(CEFR_LEVELS).nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  meetingUrl: meetingUrlSchema.nullable().optional().or(z.literal('').transform(() => null)),
  scheduleDays: z.array(z.number().int().min(1).max(7)).max(7).default([]),
  scheduleTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'class.time')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  durationMin: z.number().int().min(15).max(300).default(90),
});
export type ClassDto = z.output<typeof classSchema>;

export const joinClassSchema = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/, 'class.badCode') });
export type JoinClassDto = z.output<typeof joinClassSchema>;

export const attendanceSchema = z.object({
  date: z.iso.date(),
  marks: z.array(z.object({ userId: z.uuid(), present: z.boolean(), note: z.string().trim().max(200).optional() })).max(500),
});
export type AttendanceDto = z.output<typeof attendanceSchema>;

export const assignmentSchema = z.object({
  title: z.string().trim().min(2, 'assignment.title').max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  type: z.enum(['lesson', 'text']),
  lessonId: z.uuid().nullable().optional(),
  dueAt: z.iso.datetime().nullable().optional(),
});
export type AssignmentDto = z.output<typeof assignmentSchema>;

export const submitAnswerSchema = z.object({ answer: z.string().trim().min(1, 'assignment.empty').max(5000) });
export type SubmitAnswerDto = z.output<typeof submitAnswerSchema>;

export const gradeSchema = z.object({ score: z.number().int().min(0).max(100), note: z.string().trim().max(2000).optional() });
export type GradeDto = z.output<typeof gradeSchema>;

/** Unambiguous join-code alphabet (no 0/O, 1/I). */
export const JOIN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/* ------------------------------ responses ------------------------------ */

export interface ClassSummary {
  id: string;
  name: string;
  level: string | null;
  description: string | null;
  meetingUrl: string | null;
  scheduleDays: number[];
  scheduleTime: string | null;
  durationMin: number;
  joinCode: string;
  archived: boolean;
  memberCount: number;
  teacher: { id: string; fullName: string };
  openAssignments: number;
}

export interface ClassMemberRow {
  userId: string;
  fullName: string;
  email: string;
  level: string | null;
  joinedAt: string;
  xpWeek: number;
  lessonsCompleted: number;
  lastActive: string | null;
  attendancePct: number | null;
}

export interface AssignmentRow {
  id: string;
  title: string;
  description: string | null;
  type: 'lesson' | 'text';
  lesson: { id: string; title: string } | null;
  dueAt: string | null;
  createdAt: string;
  done: number;
  toReview: number;
  total: number;
}

export interface ClassDetail extends ClassSummary {
  members: ClassMemberRow[];
  assignments: AssignmentRow[];
  attendanceDates: string[];
}

export interface SubmissionRow {
  userId: string;
  fullName: string;
  email: string;
  status: 'pending' | 'submitted' | 'done' | 'reviewed';
  answer: string | null;
  submittedAt: string | null;
  score: number | null;
  note: string | null;
}

export interface AssignmentDetail extends AssignmentRow {
  classId: string;
  submissions: SubmissionRow[];
}

export interface AttendanceSheet {
  date: string;
  marks: { userId: string; fullName: string; present: boolean | null; note: string | null }[];
}

/** Learner's view of one of their groups. */
export interface MyClass {
  id: string;
  name: string;
  level: string | null;
  description: string | null;
  meetingUrl: string | null;
  scheduleDays: number[];
  scheduleTime: string | null;
  durationMin: number;
  teacher: string;
  attendance: { present: number; total: number };
  assignments: {
    id: string;
    title: string;
    description: string | null;
    type: 'lesson' | 'text';
    lesson: { id: string; title: string } | null;
    dueAt: string | null;
    status: 'pending' | 'submitted' | 'done' | 'reviewed';
    answer: string | null;
    score: number | null;
    note: string | null;
  }[];
}
