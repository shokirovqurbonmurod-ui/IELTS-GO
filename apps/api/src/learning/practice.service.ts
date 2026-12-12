import { Injectable, NotFoundException } from '@nestjs/common';
import { toLocalIsoDate, type CefrLevel, type ExerciseAttemptDto, type PracticeKind, type PracticeQuery, type PracticeResult, type PracticeSummary, type PracticeView } from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { gradeQuestion, toClientQuestion } from './grading.js';

const XP_PER_CORRECT = 2;
const questionsInclude = { orderBy: { sortOrder: 'asc' as const }, include: { question: { include: { options: { orderBy: { sortOrder: 'asc' as const } } } } } };

@Injectable()
export class PracticeService {
  constructor(private readonly prisma: PrismaService) {}
  private get db() {
    return this.prisma.client;
  }

  private stats(attempts: { scorePct: unknown }[]) {
    return { attempts: attempts.length, best: attempts.length ? Math.max(...attempts.map((a) => Number(a.scorePct))) : null };
  }

  async list(userId: string, kind: PracticeKind, q: PracticeQuery): Promise<PracticeSummary[]> {
    const where = { status: 'PUBLISHED' as const, ...(q.level ? { level: q.level } : {}), ...(q.ielts ? { isIelts: true } : {}) };
    const exInclude = { exercises: { where: { status: 'PUBLISHED' as const }, take: 1, include: { _count: { select: { questions: true } }, attempts: { where: { userId }, select: { scorePct: true } } } } };
    if (kind === 'reading') {
      const rows = await this.db.readingPassage.findMany({ where, orderBy: [{ level: 'asc' }, { createdAt: 'asc' }], include: exInclude });
      return rows.filter((r) => r.exercises[0]).map((r) => {
        const ex = r.exercises[0]!;
        return { id: r.id, kind, title: r.title, level: r.level as CefrLevel, ielts: r.isIelts, questions: ex._count.questions, minutes: Number(ex.instructions) || Math.ceil(r.wordCount / 40), wordCount: r.wordCount, maxPlays: null, ...this.stats(ex.attempts) };
      });
    }
    const rows = await this.db.listeningTask.findMany({ where, orderBy: [{ level: 'asc' }, { createdAt: 'asc' }], include: exInclude });
    return rows.filter((r) => r.exercises[0]).map((r) => {
      const ex = r.exercises[0]!;
      return { id: r.id, kind, title: r.title, level: r.level as CefrLevel, ielts: r.isIelts, questions: ex._count.questions, minutes: null, wordCount: null, maxPlays: r.maxPlays, ...this.stats(ex.attempts) };
    });
  }

  private async load(kind: PracticeKind, id: string) {
    const exercise = await this.db.exercise.findFirst({
      where: { status: 'PUBLISHED', ...(kind === 'reading' ? { readingId: id, reading: { status: 'PUBLISHED' } } : { listeningId: id, listening: { status: 'PUBLISHED' } }) },
      include: { questions: questionsInclude, reading: true, listening: { include: { audio: true } } },
    });
    if (!exercise) throw new NotFoundException({ message: 'Not found', code: 'practice.notFound' });
    return exercise;
  }

  async view(userId: string, kind: PracticeKind, id: string): Promise<PracticeView> {
    const ex = await this.load(kind, id);
    const summary = (await this.list(userId, kind, {})).find((s) => s.id === id)!;
    return {
      ...summary,
      exerciseId: ex.id,
      body: ex.reading?.body ?? null,
      script: ex.listening?.audio.transcript ?? null,
      questionList: ex.questions.map((eq) => toClientQuestion(eq.question)),
    };
  }

  async check(userId: string, kind: PracticeKind, id: string, dto: ExerciseAttemptDto, now = new Date()): Promise<PracticeResult> {
    const ex = await this.load(kind, id);
    const answers = new Map(dto.answers.map((a) => [a.questionId, a.value]));
    const items = ex.questions.map((eq) => ({ questionId: eq.questionId, ...gradeQuestion(eq.question, answers.get(eq.questionId) ?? null) }));
    const correct = items.filter((i) => i.correct).length;
    const total = items.length;
    const scorePct = total ? Math.round((correct / total) * 10000) / 100 : 0;
    const profile = await this.db.profile.findUnique({ where: { userId }, select: { timezone: true } });
    const today = toLocalIsoDate(now, profile?.timezone ?? 'Asia/Tashkent');
    const date = new Date(`${today}T00:00:00Z`);
    const minutes = Math.max(1, Math.round((dto.durationSec ?? 60) / 60));
    const skill = kind === 'reading' ? 'READING' : 'LISTENING';

    const xp = await this.db.$transaction(async (tx) => {
      await tx.exerciseAttempt.create({ data: { userId, exerciseId: ex.id, answers: dto.answers as object, correct, total, scorePct, durationSec: dto.durationSec } });
      // XP for correct answers, once per text per day (retries are free practice).
      const x = correct
        ? await tx.xpEvent.createMany({ data: [{ userId, reason: 'EXERCISE_CORRECT', amount: correct * XP_PER_CORRECT, sourceType: kind, sourceId: `${ex.id}:${today}` }], skipDuplicates: true })
        : { count: 0 };
      const gained = x.count ? correct * XP_PER_CORRECT : 0;
      const s = await tx.skillScore.findUnique({ where: { userId_skill: { userId, skill } } });
      const samples = (s?.samples ?? 0) + 1;
      const score = Math.round(((s?.score ?? 0) * (samples - 1) + scorePct) / samples);
      await tx.skillScore.upsert({ where: { userId_skill: { userId, skill } }, create: { userId, skill, score, samples }, update: { score, samples } });
      await tx.dailyActivity.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, minutes, xp: gained },
        update: { minutes: { increment: minutes }, xp: { increment: gained } },
      });
      return gained;
    });
    return { exerciseId: ex.id, correct, total, scorePct, items, xp };
  }
}
