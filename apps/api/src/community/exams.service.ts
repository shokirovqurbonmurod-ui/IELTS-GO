import { randomInt } from 'node:crypto';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { toLocalIsoDate, type CefrLevel, type ExamResult, type ExamSession, type ExamSubmitDto, type ExamSummary, type Skill } from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { gradeQuestion, toClientQuestion } from '../learning/grading.js';

/** XP for passing a test, once per test. */
const PASS_XP = 30;
/** Answers sent a little after the deadline (slow network, auto-submit) are still accepted. */
const GRACE_MS = 2 * 60_000;
type DrawFilter = { levels?: CefrLevel[]; skills?: Skill[]; types?: ('MULTIPLE_CHOICE' | 'GAP_FILL')[] };

function sample<T>(list: T[], n: number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a.slice(0, n);
}

/**
 * Test centre: timed practice tests that draw fresh questions from the original course
 * bank on every attempt. Scores are practice estimates, never official results.
 */
@Injectable()
export class ExamsService {
  constructor(private readonly prisma: PrismaService) {}
  private get db() {
    return this.prisma.client;
  }

  private readonly practice = { family: 'INTERNAL', type: 'PROGRESS_TEST', status: 'PUBLISHED', isDemo: false } as const;

  async list(userId: string): Promise<ExamSummary[]> {
    const now = new Date();
    const exams = await this.db.exam.findMany({
      where: this.practice,
      orderBy: [{ level: { sortOrder: 'asc' } }, { slug: 'asc' }],
      include: {
        level: { select: { code: true } },
        sections: { select: { drawCount: true } },
        attempts: { where: { userId }, orderBy: { startedAt: 'desc' }, select: { status: true, scorePct: true, passed: true, submittedAt: true, deadlineAt: true } },
      },
    });
    return exams.map((e) => {
      const done = e.attempts.filter((a) => a.status === 'SUBMITTED');
      const last = done[0];
      return {
        slug: e.slug,
        title: e.title,
        description: e.instructions,
        level: (e.level?.code as CefrLevel) ?? null,
        timeLimitMin: e.timeLimitMin ?? 20,
        questionCount: e.sections.reduce((s, x) => s + (x.drawCount ?? 0), 0),
        passScorePct: e.passScorePct ?? 70,
        attempts: done.length,
        best: done.length ? Math.max(...done.map((a) => Number(a.scorePct))) : null,
        last: last ? { scorePct: Number(last.scorePct), passed: !!last.passed, at: last.submittedAt!.toISOString() } : null,
        inProgress: e.attempts.some((a) => a.status === 'IN_PROGRESS' && a.deadlineAt && a.deadlineAt.getTime() + GRACE_MS > now.getTime()),
      };
    });
  }

  private async serve(attempt: { id: string; deadlineAt: Date | null; questionOrder: unknown }, exam: { slug: string; title: string }): Promise<ExamSession> {
    const ids = attempt.questionOrder as string[];
    const qs = await this.db.question.findMany({ where: { id: { in: ids } }, include: { options: { orderBy: { sortOrder: 'asc' } } } });
    const byId = new Map(qs.map((q) => [q.id, q]));
    return {
      attemptId: attempt.id,
      slug: exam.slug,
      title: exam.title,
      deadlineAt: attempt.deadlineAt!.toISOString(),
      questions: ids.map((id) => byId.get(id)).filter((q) => !!q).map((q) => toClientQuestion(q)),
    };
  }

  async start(userId: string, slug: string, now = new Date()): Promise<ExamSession> {
    const exam = await this.db.exam.findFirst({ where: { slug, ...this.practice }, include: { sections: { orderBy: { sortOrder: 'asc' } } } });
    if (!exam) throw new NotFoundException({ message: 'Test not found', code: 'exam.notFound' });
    const open = await this.db.examAttempt.findFirst({ where: { userId, examId: exam.id, status: 'IN_PROGRESS' }, orderBy: { startedAt: 'desc' } });
    if (open?.deadlineAt && open.deadlineAt.getTime() > now.getTime()) return this.serve(open, exam);
    if (open) await this.db.examAttempt.update({ where: { id: open.id }, data: { status: 'EXPIRED' } });

    const picked: string[] = [];
    for (const s of exam.sections) {
      const f = (s.drawFilter ?? {}) as DrawFilter;
      const pool = await this.db.question.findMany({
        where: {
          status: 'PUBLISHED',
          id: { notIn: picked },
          NOT: { tags: { hasSome: ['placement', 'ielts-mock'] } },
          ...(f.levels?.length ? { level: { in: f.levels } } : {}),
          ...(f.skills?.length ? { skill: { in: f.skills } } : {}),
          type: { in: f.types?.length ? f.types : ['MULTIPLE_CHOICE', 'GAP_FILL'] },
        },
        select: { id: true },
      });
      picked.push(...sample(pool, s.drawCount ?? 10).map((q) => q.id));
    }
    if (!picked.length) throw new ConflictException({ message: 'No questions available', code: 'exam.empty' });
    const attempt = await this.db.examAttempt.create({
      data: { userId, examId: exam.id, questionOrder: picked, deadlineAt: new Date(now.getTime() + (exam.timeLimitMin ?? 20) * 60_000), maxScore: picked.length },
    });
    return this.serve(attempt, exam);
  }

  async submit(userId: string, attemptId: string, dto: ExamSubmitDto, now = new Date()): Promise<ExamResult> {
    const attempt = await this.db.examAttempt.findUnique({ where: { id: attemptId }, include: { exam: true } });
    if (!attempt || attempt.userId !== userId) throw new NotFoundException({ message: 'Attempt not found', code: 'exam.attempt' });
    if (attempt.status !== 'IN_PROGRESS') throw new ConflictException({ message: 'Already submitted', code: 'exam.submitted' });
    if (attempt.deadlineAt && now.getTime() > attempt.deadlineAt.getTime() + GRACE_MS) {
      await this.db.examAttempt.update({ where: { id: attemptId }, data: { status: 'EXPIRED' } });
      throw new ForbiddenException({ message: 'Time is up', code: 'exam.expired' });
    }
    const ids = attempt.questionOrder as string[];
    const allowed = new Set(ids);
    if (dto.answers.some((a) => !allowed.has(a.questionId))) throw new ConflictException({ message: 'Answers do not match the test', code: 'exam.mismatch' });
    const given = new Map(dto.answers.map((a) => [a.questionId, a.value]));
    const qs = await this.db.question.findMany({ where: { id: { in: ids } }, include: { options: true } });
    const byId = new Map(qs.map((q) => [q.id, q]));

    const items = ids
      .map((id) => byId.get(id))
      .filter((q) => !!q)
      .map((q) => {
        const value = given.get(q.id) ?? null;
        return { q, value, ...gradeQuestion(q, value) };
      });
    const correct = items.filter((i) => i.correct).length;
    const total = items.length;
    const scorePct = Math.round((correct / Math.max(1, total)) * 10000) / 100;
    const passScorePct = attempt.exam.passScorePct ?? 70;
    const passed = scorePct >= passScorePct;

    let xp = 0;
    await this.db.$transaction(async (tx) => {
      // Only one submit wins, even if the browser sends it twice.
      const r = await tx.examAttempt.updateMany({
        where: { id: attemptId, status: 'IN_PROGRESS' },
        data: { status: 'SUBMITTED', submittedAt: now, rawScore: correct, maxScore: total, scorePct, passed },
      });
      if (!r.count) throw new ConflictException({ message: 'Already submitted', code: 'exam.submitted' });
      await tx.examAnswer.createMany({
        data: items.map((i) => ({ attemptId, questionId: i.q.id, response: { value: i.value }, isCorrect: i.correct, points: i.correct ? 1 : 0 })),
      });
      if (passed) {
        const x = await tx.xpEvent.createMany({ data: [{ userId, reason: 'EXAM_PASSED', amount: PASS_XP, sourceType: 'exam', sourceId: attempt.examId }], skipDuplicates: true });
        xp = x.count * PASS_XP;
      }
      if (xp) {
        const profile = await tx.profile.findUnique({ where: { userId }, select: { timezone: true } });
        const date = new Date(`${toLocalIsoDate(now, profile?.timezone ?? 'Asia/Tashkent')}T00:00:00Z`);
        await tx.dailyActivity.upsert({ where: { userId_date: { userId, date } }, create: { userId, date, xp }, update: { xp: { increment: xp } } });
      }
    });

    const skills = new Map<string, { correct: number; total: number }>();
    for (const i of items) {
      const s = skills.get(i.q.skill ?? 'GRAMMAR') ?? { correct: 0, total: 0 };
      s.total++;
      if (i.correct) s.correct++;
      skills.set(i.q.skill ?? 'GRAMMAR', s);
    }
    return {
      attemptId,
      scorePct,
      correct,
      total,
      passed,
      passScorePct,
      xp,
      skills: [...skills].map(([skill, v]) => ({ skill, ...v })),
      items: items.map((i) => ({ questionId: i.q.id, prompt: i.q.prompt, correct: i.correct, expected: i.expected, explanation: i.explanation })),
    };
  }
}
