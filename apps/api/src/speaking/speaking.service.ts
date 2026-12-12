import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@ea/database';
import { z } from 'zod';
import {
  CEFR_LEVELS,
  speakingMetrics,
  toLocalIsoDate,
  type CefrLevel,
  type SpeakingAttemptView,
  type SpeakingFeedback,
  type SpeakingQuery,
  type SpeakingSubmitDto,
  type SpeakingTaskView,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiService } from '../ai/ai.service.js';
import { PROMPT_VERSION, speakingSystem } from '../ai/prompts.js';

const SPEAK_XP = 10;

/** What Claude must return. Ranges are checked again after parsing. */
const FeedbackSchema = z.object({
  summary: z.string(),
  band: z.number().nullable(),
  cefr: z.enum(CEFR_LEVELS).nullable(),
  criteria: z.array(z.object({ key: z.enum(['fluency', 'vocabulary', 'grammar', 'coherence']), score: z.number(), comment: z.string() })),
  corrections: z.array(z.object({ original: z.string(), corrected: z.string(), why: z.string() })),
  vocabulary: z.array(z.object({ basic: z.string(), better: z.string(), example: z.string() })),
  improved: z.string(),
});
const half = (n: number) => Math.min(9, Math.max(0, Math.round(n * 2) / 2));

function clean(f: z.infer<typeof FeedbackSchema>, ielts: boolean): SpeakingFeedback {
  return {
    summary: f.summary.slice(0, 2000),
    band: ielts && f.band != null ? half(f.band) : null,
    cefr: f.cefr,
    criteria: f.criteria.slice(0, 4).map((c) => ({ ...c, score: half(c.score), comment: c.comment.slice(0, 600) })),
    corrections: f.corrections.slice(0, 5),
    vocabulary: f.vocabulary.slice(0, 5),
    improved: f.improved.slice(0, 4000),
  };
}

@Injectable()
export class SpeakingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}
  private get db() {
    return this.prisma.client;
  }

  async tasks(userId: string, q: SpeakingQuery): Promise<SpeakingTaskView[]> {
    const rows = await this.db.speakingTask.findMany({
      where: {
        status: 'PUBLISHED',
        ...(q.level ? { level: q.level } : {}),
        ...(q.part === 'general' ? { ieltsPart: null } : q.part ? { ieltsPart: Number(q.part) } : {}),
      },
      orderBy: [{ ieltsPart: { sort: 'asc', nulls: 'first' } }, { level: 'asc' }, { title: 'asc' }],
      include: { attempts: { where: { userId }, select: { feedback: { select: { estimatedScore: true }, take: 1 } } } },
    });
    return rows.map((t) => {
      const scores = t.attempts.map((a) => a.feedback[0]?.estimatedScore).filter((s) => s != null).map(Number);
      return {
        id: t.id,
        title: t.title,
        prompt: t.prompt,
        ieltsPart: t.ieltsPart,
        cueCard: (t.cueCard as string[] | null) ?? null,
        level: t.level as CefrLevel,
        prepSeconds: t.prepSeconds,
        speakSeconds: t.speakSeconds,
        attempts: t.attempts.length,
        best: scores.length ? Math.max(...scores) : null,
      };
    });
  }

  async task(userId: string, id: string): Promise<SpeakingTaskView> {
    const t = (await this.tasks(userId, {})).find((x) => x.id === id);
    if (!t) throw new NotFoundException({ message: 'Task not found', code: 'speaking.notFound' });
    return t;
  }

  private view(a: Prisma.SpeakingAttemptGetPayload<{ include: { task: { select: { title: true } }; feedback: true } }>, xp = 0, note: SpeakingAttemptView['feedbackNote'] = null): SpeakingAttemptView {
    const f = a.feedback[0];
    return {
      id: a.id,
      taskId: a.taskId,
      taskTitle: a.task?.title ?? null,
      transcript: a.transcript ?? '',
      durationSec: a.durationSec ?? 0,
      createdAt: a.createdAt.toISOString(),
      metrics: speakingMetrics(a.transcript ?? '', a.durationSec ?? 0),
      feedback: f ? ({ summary: f.summary, ...(f.details as object) } as SpeakingFeedback) : null,
      feedbackNote: f ? null : note,
      xp,
    };
  }

  async history(userId: string, taskId?: string): Promise<SpeakingAttemptView[]> {
    const rows = await this.db.speakingAttempt.findMany({
      where: { userId, ...(taskId ? { taskId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { task: { select: { title: true } }, feedback: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    return rows.map((a) => this.view(a));
  }

  async submit(userId: string, taskId: string, dto: SpeakingSubmitDto & { feedback: boolean }, now = new Date()): Promise<SpeakingAttemptView> {
    const task = await this.db.speakingTask.findFirst({ where: { id: taskId, status: 'PUBLISHED' } });
    if (!task) throw new NotFoundException({ message: 'Task not found', code: 'speaking.notFound' });
    const profile = await this.db.profile.findUnique({ where: { userId }, select: { timezone: true, locale: true } });
    const today = toLocalIsoDate(now, profile?.timezone ?? 'Asia/Tashkent');
    const date = new Date(`${today}T00:00:00Z`);

    const attempt = await this.db.speakingAttempt.create({ data: { userId, taskId, transcript: dto.transcript, durationSec: dto.durationSec, status: 'SUBMITTED' } });
    // XP once per task per day.
    const x = await this.db.xpEvent.createMany({ data: [{ userId, reason: 'SPEAKING_COMPLETED', amount: SPEAK_XP, sourceType: 'speaking', sourceId: `${taskId}:${today}` }], skipDuplicates: true });
    const xp = x.count * SPEAK_XP;
    await this.db.dailyActivity.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, xp, minutes: Math.max(1, Math.round(dto.durationSec / 60)) },
      update: { xp: { increment: xp }, minutes: { increment: Math.max(1, Math.round(dto.durationSec / 60)) } },
    });

    let note: SpeakingAttemptView['feedbackNote'] = null;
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
        const ielts = task.ieltsPart != null;
        const cue = (task.cueCard as string[] | null)?.map((c) => `- ${c}`).join('\n');
        const user = [
          `Task (${ielts ? `IELTS Speaking Part ${task.ieltsPart}` : `general speaking, level ${task.level}`}): ${task.prompt}`,
          cue ? `Cue card points:\n${cue}` : '',
          `Speaking time: ${dto.durationSec} seconds.`,
          `Transcript:\n"""${dto.transcript}"""`,
        ].filter(Boolean).join('\n\n');
        const r = await this.ai.ai.structured(speakingSystem((profile?.locale ?? 'uz') as 'uz' | 'ru' | 'en'), user, FeedbackSchema, 'medium');
        if (r.ok) {
          const f = clean(r.value, ielts);
          const { summary, ...details } = f;
          await this.db.aiFeedback.create({
            data: {
              speakingId: attempt.id,
              model: r.model.slice(0, 80),
              promptVersion: PROMPT_VERSION,
              summary,
              details: details as unknown as Prisma.InputJsonValue,
              estimatedScore: f.band ?? (f.criteria.length ? half(f.criteria.reduce((s, c) => s + c.score, 0) / f.criteria.length) : null),
            },
          });
          await this.ai.record(userId, day, r.inputTokens, r.outputTokens);
        } else {
          await this.ai.refund(userId, day);
          note = 'failed';
        }
      }
    }
    const full = await this.db.speakingAttempt.findUniqueOrThrow({ where: { id: attempt.id }, include: { task: { select: { title: true } }, feedback: true } });
    return this.view(full, xp, note);
  }
}
