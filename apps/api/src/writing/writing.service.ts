import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@ea/database';
import { z } from 'zod';
import {
  CEFR_LEVELS,
  PERMISSIONS,
  WRITING_CRITERIA,
  isIeltsWriting,
  toLocalIsoDate,
  writingMetrics,
  type CefrLevel,
  type FeedbackReviewDto,
  type ReviewDetail,
  type ReviewQueueItem,
  type ReviewStatus,
  type TeacherReview,
  type WritingChart,
  type WritingFeedback,
  type WritingKind,
  type WritingQuery,
  type WritingSubmissionView,
  type WritingSubmitDto,
  type WritingTaskDetail,
  type WritingTaskView,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiService } from '../ai/ai.service.js';
import { PROMPT_VERSION, writingSystem } from '../ai/prompts.js';
import type { RequestUser } from '../common/decorators.js';

const WRITE_XP = 15;

const FeedbackSchema = z.object({
  summary: z.string(),
  band: z.number().nullable(),
  cefr: z.enum(CEFR_LEVELS).nullable(),
  criteria: z.array(z.object({ key: z.enum(WRITING_CRITERIA), score: z.number(), comment: z.string() })),
  corrections: z.array(z.object({ original: z.string(), corrected: z.string(), why: z.string() })),
  vocabulary: z.array(z.object({ basic: z.string(), better: z.string(), example: z.string() })),
  improved: z.string(),
});
const half = (n: number) => Math.min(9, Math.max(0, Math.round(n * 2) / 2));

function clean(f: z.infer<typeof FeedbackSchema>, ielts: boolean): WritingFeedback {
  const criteria = f.criteria.slice(0, 4).map((c) => ({ ...c, score: half(c.score), comment: c.comment.slice(0, 800) }));
  const avg = criteria.length ? half(criteria.reduce((s, c) => s + c.score, 0) / criteria.length) : null;
  return {
    summary: f.summary.slice(0, 2000),
    band: ielts ? (f.band != null ? half(f.band) : avg) : null,
    cefr: f.cefr,
    criteria,
    corrections: f.corrections.slice(0, 6),
    vocabulary: f.vocabulary.slice(0, 5),
    improved: f.improved.slice(0, 4000),
  };
}

type Rubric = { chart?: WritingChart; tips?: string[] } | null;
type FeedbackRow = Prisma.AiFeedbackGetPayload<{ include: { reviewer: { select: { email: true; profile: { select: { fullName: true } } } } } }>;
const feedbackInclude = { orderBy: { createdAt: 'desc' as const }, take: 1, include: { reviewer: { select: { email: true, profile: { select: { fullName: true } } } } } };

function reviewOf(f: FeedbackRow): TeacherReview {
  return {
    status: f.reviewStatus as ReviewStatus,
    adjustedScore: f.adjustedScore != null ? Number(f.adjustedScore) : null,
    note: f.reviewerNote,
    reviewer: f.reviewer ? f.reviewer.profile?.fullName || f.reviewer.email : null,
    reviewedAt: f.reviewedAt?.toISOString() ?? null,
  };
}
function scoreOf(f: FeedbackRow | undefined): number | null {
  if (!f) return null;
  if (f.reviewStatus === 'REJECTED') return null;
  if (f.reviewStatus === 'ADJUSTED' && f.adjustedScore != null) return Number(f.adjustedScore);
  return f.estimatedScore != null ? Number(f.estimatedScore) : null;
}

@Injectable()
export class WritingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}
  private get db() {
    return this.prisma.client;
  }

  async tasks(userId: string, q: WritingQuery): Promise<WritingTaskView[]> {
    const rows = await this.db.writingTask.findMany({
      where: { status: 'PUBLISHED', ...(q.level ? { level: q.level } : {}), ...(q.kind ? { kind: q.kind } : {}) },
      orderBy: [{ level: 'asc' }, { title: 'asc' }],
      include: { submissions: { where: { userId, status: { not: 'DRAFT' } }, select: { feedback: feedbackInclude } } },
    });
    const order = ['SENTENCE', 'PARAGRAPH', 'EMAIL', 'ESSAY', 'IELTS_TASK1', 'IELTS_TASK2'];
    return rows
      .map((t) => {
        const r = t.rubric as Rubric;
        const scores = t.submissions.map((s) => scoreOf(s.feedback[0])).filter((s): s is number => s != null);
        return {
          id: t.id,
          title: t.title,
          prompt: t.prompt,
          kind: t.kind as WritingKind,
          level: t.level as CefrLevel,
          minWords: t.minWords,
          timeLimitMin: t.timeLimitMin,
          chart: r?.chart ?? null,
          tips: r?.tips ?? [],
          attempts: t.submissions.length,
          best: scores.length ? Math.max(...scores) : null,
        };
      })
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.level.localeCompare(b.level));
  }

  async task(userId: string, id: string): Promise<WritingTaskDetail> {
    const t = (await this.tasks(userId, {})).find((x) => x.id === id);
    if (!t) throw new NotFoundException({ message: 'Task not found', code: 'writing.notFound' });
    const draft = await this.db.writingSubmission.findFirst({ where: { userId, taskId: id, status: 'DRAFT' }, orderBy: { createdAt: 'desc' } });
    return { ...t, draft: draft ? { text: draft.text, updatedAt: draft.createdAt.toISOString() } : null };
  }

  /** One draft per task; the timestamp shows when it was last saved. */
  async saveDraft(userId: string, taskId: string, text: string) {
    const task = await this.db.writingTask.findFirst({ where: { id: taskId, status: 'PUBLISHED' }, select: { id: true } });
    if (!task) throw new NotFoundException({ message: 'Task not found', code: 'writing.notFound' });
    const wordCount = writingMetrics(text).words;
    const existing = await this.db.writingSubmission.findFirst({ where: { userId, taskId, status: 'DRAFT' }, select: { id: true } });
    const now = new Date();
    if (existing) await this.db.writingSubmission.update({ where: { id: existing.id }, data: { text, wordCount, createdAt: now } });
    else await this.db.writingSubmission.create({ data: { userId, taskId, text, wordCount, status: 'DRAFT', createdAt: now } });
    return { savedAt: now.toISOString(), words: wordCount };
  }

  private view(
    s: Prisma.WritingSubmissionGetPayload<{ include: { task: true; feedback: typeof feedbackInclude } }>,
    xp = 0,
    note: WritingSubmissionView['feedbackNote'] = null,
  ): WritingSubmissionView {
    const f = s.feedback[0];
    return {
      id: s.id,
      taskId: s.taskId,
      taskTitle: s.task.title,
      kind: s.task.kind as WritingKind,
      level: s.task.level as CefrLevel,
      minWords: s.task.minWords,
      text: s.text,
      wordCount: s.wordCount,
      submittedAt: (s.submittedAt ?? s.createdAt).toISOString(),
      metrics: writingMetrics(s.text),
      feedback: f ? ({ summary: f.summary, ...(f.details as object) } as WritingFeedback) : null,
      score: scoreOf(f),
      review: f && f.reviewStatus !== 'PENDING' ? reviewOf(f) : null,
      feedbackNote: f ? null : note,
      xp,
    };
  }

  async history(userId: string, taskId?: string): Promise<WritingSubmissionView[]> {
    const rows = await this.db.writingSubmission.findMany({
      where: { userId, status: { not: 'DRAFT' }, ...(taskId ? { taskId } : {}) },
      orderBy: { submittedAt: 'desc' },
      take: 30,
      include: { task: true, feedback: feedbackInclude },
    });
    return rows.map((s) => this.view(s));
  }

  async submission(userId: string, id: string): Promise<WritingSubmissionView> {
    const s = await this.db.writingSubmission.findFirst({ where: { id, userId, status: { not: 'DRAFT' } }, include: { task: true, feedback: feedbackInclude } });
    if (!s) throw new NotFoundException({ message: 'Submission not found', code: 'writing.submissionNotFound' });
    return this.view(s);
  }

  async submit(userId: string, taskId: string, dto: Required<Omit<WritingSubmitDto, 'seconds'>> & { seconds: number }, now = new Date()): Promise<WritingSubmissionView> {
    const task = await this.db.writingTask.findFirst({ where: { id: taskId, status: 'PUBLISHED' } });
    if (!task) throw new NotFoundException({ message: 'Task not found', code: 'writing.notFound' });
    const profile = await this.db.profile.findUnique({ where: { userId }, select: { timezone: true, locale: true } });
    const today = toLocalIsoDate(now, profile?.timezone ?? 'Asia/Tashkent');
    const date = new Date(`${today}T00:00:00Z`);
    const metrics = writingMetrics(dto.text);

    const draft = await this.db.writingSubmission.findFirst({ where: { userId, taskId, status: 'DRAFT' }, select: { id: true } });
    const data = { text: dto.text, wordCount: metrics.words, status: 'SUBMITTED' as const, submittedAt: now };
    const sub = draft ? await this.db.writingSubmission.update({ where: { id: draft.id }, data }) : await this.db.writingSubmission.create({ data: { userId, taskId, ...data } });

    // XP once per task per day, and only for a real attempt (at least the minimum length).
    let xp = 0;
    if (metrics.words >= Math.max(task.minWords, 5)) {
      const x = await this.db.xpEvent.createMany({ data: [{ userId, reason: 'WRITING_SUBMITTED', amount: WRITE_XP, sourceType: 'writing', sourceId: `${taskId}:${today}` }], skipDuplicates: true });
      xp = x.count * WRITE_XP;
    }
    const minutes = Math.max(1, Math.round(dto.seconds / 60));
    await this.db.dailyActivity.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, xp, minutes },
      update: { xp: { increment: xp }, minutes: { increment: minutes } },
    });

    let note: WritingSubmissionView['feedbackNote'] = null;
    if (!dto.feedback) note = 'skipped';
    else if (!this.ai.ai.available) note = 'unavailable';
    else {
      let day: Date | null = null;
      try {
        day = await this.ai.reserve(userId, now);
      } catch {
        note = 'limit';
      }
      if (day) {
        const ielts = isIeltsWriting(task.kind);
        const r0 = task.rubric as Rubric;
        const chart = r0?.chart
          ? `Data (${r0.chart.type} chart "${r0.chart.title}", unit: ${r0.chart.unit}):\n` +
            r0.chart.series.map((s) => `${s.name}: ` + r0.chart!.labels.map((l, i) => `${l}=${s.values[i]}`).join(', ')).join('\n')
          : '';
        const user = [
          `Task type: ${task.kind}${ielts ? '' : `, level ${task.level}`}. Minimum words: ${task.minWords}.`,
          `Task: ${task.prompt}`,
          chart,
          `Learner's text (${metrics.words} words):\n"""${dto.text}"""`,
        ].filter(Boolean).join('\n\n');
        const r = await this.ai.ai.structured(writingSystem((profile?.locale ?? 'uz') as 'uz' | 'ru' | 'en'), user, FeedbackSchema, 'medium');
        if (r.ok) {
          const f = clean(r.value, ielts);
          const { summary, ...details } = f;
          await this.db.aiFeedback.create({
            data: {
              writingId: sub.id,
              model: r.model.slice(0, 80),
              promptVersion: PROMPT_VERSION,
              summary,
              details: details as unknown as Prisma.InputJsonValue,
              estimatedScore: f.band ?? (f.criteria.length ? half(f.criteria.reduce((s, c) => s + c.score, 0) / f.criteria.length) : null),
            },
          });
          await this.db.writingSubmission.update({ where: { id: sub.id }, data: { status: 'AI_REVIEWED' } });
          await this.ai.record(userId, day, r.inputTokens, r.outputTokens);
        } else {
          await this.ai.refund(userId, day);
          note = 'failed';
        }
      }
    }
    const full = await this.db.writingSubmission.findUniqueOrThrow({ where: { id: sub.id }, include: { task: true, feedback: feedbackInclude } });
    return this.view(full, xp, note);
  }

  /* ------------------------------ Teacher review ------------------------------ */

  /** Teachers review students in their own classes; user managers see everyone. */
  private scope(actor: RequestUser): Prisma.AiFeedbackWhereInput {
    const base: Prisma.AiFeedbackWhereInput = { writingId: { not: null } };
    if (actor.permissions.includes(PERMISSIONS.USER_MANAGE)) return base;
    return { ...base, writing: { user: { classMemberships: { some: { class: { teacherId: actor.id } } } } } };
  }

  async queue(actor: RequestUser, status: ReviewStatus | 'ALL' = 'PENDING'): Promise<ReviewQueueItem[]> {
    const rows = await this.db.aiFeedback.findMany({
      where: { ...this.scope(actor), ...(status === 'ALL' ? {} : { reviewStatus: status }) },
      orderBy: { createdAt: status === 'PENDING' ? 'asc' : 'desc' },
      take: 100,
      include: { reviewer: { select: { email: true, profile: { select: { fullName: true } } } }, writing: { include: { task: true, user: { select: { email: true, profile: { select: { fullName: true } } } } } } },
    });
    return rows.map((f) => this.item(f));
  }

  private item(f: FeedbackRow & { writing: Prisma.WritingSubmissionGetPayload<{ include: { task: true; user: { select: { email: true; profile: { select: { fullName: true } } } } } }> | null }): ReviewQueueItem {
    const w = f.writing!;
    return {
      feedbackId: f.id,
      submissionId: w.id,
      student: w.user.profile?.fullName || w.user.email,
      taskTitle: w.task.title,
      kind: w.task.kind as WritingKind,
      level: w.task.level as CefrLevel,
      wordCount: w.wordCount,
      minWords: w.task.minWords,
      score: scoreOf(f),
      status: f.reviewStatus as ReviewStatus,
      createdAt: f.createdAt.toISOString(),
    };
  }

  private async load(actor: RequestUser, feedbackId: string) {
    const f = await this.db.aiFeedback.findFirst({
      where: { id: feedbackId, ...this.scope(actor) },
      include: { reviewer: { select: { email: true, profile: { select: { fullName: true } } } }, writing: { include: { task: true, user: { select: { email: true, profile: { select: { fullName: true } } } } } } },
    });
    if (!f) throw new NotFoundException({ message: 'Review not found', code: 'review.notFound' });
    return f;
  }

  async reviewDetail(actor: RequestUser, feedbackId: string): Promise<ReviewDetail> {
    const f = await this.load(actor, feedbackId);
    return {
      ...this.item(f),
      prompt: f.writing!.task.prompt,
      text: f.writing!.text,
      feedback: { summary: f.summary, ...(f.details as object) } as WritingFeedback,
      review: reviewOf(f),
    };
  }

  async review(actor: RequestUser, feedbackId: string, dto: Required<FeedbackReviewDto>, now = new Date()): Promise<ReviewDetail> {
    const f = await this.load(actor, feedbackId);
    if (f.writing!.userId === actor.id) throw new ForbiddenException({ message: 'Own work', code: 'review.own' });
    await this.db.$transaction([
      this.db.aiFeedback.update({
        where: { id: f.id },
        data: {
          reviewStatus: dto.status,
          adjustedScore: dto.status === 'ADJUSTED' ? dto.adjustedScore : null,
          reviewerNote: dto.note || null,
          reviewerId: actor.id,
          reviewedAt: now,
        },
      }),
      this.db.writingSubmission.update({ where: { id: f.writing!.id }, data: { status: 'TEACHER_REVIEWED' } }),
      this.db.notification.create({
        data: { userId: f.writing!.userId, type: 'FEEDBACK', title: f.writing!.task.title, body: dto.note?.slice(0, 300) || 'Your writing was reviewed by a teacher.', link: `/writing/${f.writing!.id}` },
      }),
    ]);
    return this.reviewDetail(actor, feedbackId);
  }
}
