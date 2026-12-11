import { createHash, randomInt } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import {
  CEFR_LEVELS,
  PLACEMENT_BLOCK_SIZE,
  PLACEMENT_EXAM_SLUG,
  PLACEMENT_TIME_LIMIT_MIN,
  estimatePlacement,
  nextPlacementLevel,
  type CefrLevel,
  type PlacementBlockDto,
  type PlacementBlockScore,
  type PlacementQuestion,
  type PlacementResult,
  type PlacementState,
  type Skill,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

/** Shape stored in exam_attempts.question_order for placement attempts. */
interface StoredBlock {
  level: CefrLevel;
  questionIds: string[];
  correct?: number;
  total?: number;
}
interface StoredOrder {
  blocks: StoredBlock[];
}

type Tx = Parameters<Parameters<PrismaService['client']['$transaction']>[0]>[0];

/**
 * Staged A1→C1 placement test. All grading happens here: the client never
 * receives which option is correct, and the frozen question list per block
 * stops anyone from answering questions they were not served.
 */
@Injectable()
export class PlacementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  async getState(userId: string): Promise<PlacementState> {
    const active = await this.findActive(userId);
    if (active) {
      if (active.deadlineAt && active.deadlineAt < new Date()) return this.finish(active.id, userId, true);
      return this.inProgressState(active.id, active.questionOrder as unknown as StoredOrder, active.deadlineAt!);
    }
    const last = await this.db.examAttempt.findFirst({
      where: { userId, exam: { slug: PLACEMENT_EXAM_SLUG }, status: { in: ['GRADED', 'EXPIRED'] } },
      orderBy: { submittedAt: 'desc' },
    });
    return last ? { status: 'done', result: this.toResult(last) } : { status: 'not_started' };
  }

  /** Resumes the active attempt, or starts a new one at A1. */
  async start(userId: string): Promise<PlacementState> {
    const active = await this.findActive(userId);
    if (active && (!active.deadlineAt || active.deadlineAt > new Date())) {
      return this.inProgressState(active.id, active.questionOrder as unknown as StoredOrder, active.deadlineAt!);
    }
    if (active) await this.finish(active.id, userId, true);

    const exam = await this.db.exam.findUnique({ where: { slug: PLACEMENT_EXAM_SLUG } });
    if (!exam || exam.status !== 'PUBLISHED') {
      throw new ServiceUnavailableException({ message: 'Placement test is not configured', code: 'placement.unavailable' });
    }
    const first = await this.drawBlock('A1');
    const deadlineAt = new Date(Date.now() + PLACEMENT_TIME_LIMIT_MIN * 60_000);
    const order: StoredOrder = { blocks: [first] };
    const attempt = await this.db.examAttempt.create({
      data: { userId, examId: exam.id, questionOrder: order as object, deadlineAt },
    });
    this.audit.log('placement.started', { actorId: userId, entityType: 'exam_attempt', entityId: attempt.id });
    return this.inProgressState(attempt.id, order, deadlineAt);
  }

  /** Grades the current block, then serves the next level or finishes the test. */
  async submitBlock(userId: string, attemptId: string, dto: PlacementBlockDto): Promise<PlacementState> {
    const outcome = await this.db.$transaction(async (tx) => {
      // Row lock: two concurrent submissions of the same block cannot both pass.
      await tx.$queryRaw`SELECT id FROM exam_attempts WHERE id = ${attemptId}::uuid FOR UPDATE`;
      const attempt = await tx.examAttempt.findFirst({
        where: { id: attemptId, userId, exam: { slug: PLACEMENT_EXAM_SLUG } },
      });
      if (!attempt) throw new NotFoundException({ message: 'Attempt not found', code: 'placement.notFound' });
      if (attempt.status !== 'IN_PROGRESS') {
        throw new ConflictException({ message: 'Attempt already finished', code: 'placement.finished' });
      }
      const expired = !!attempt.deadlineAt && attempt.deadlineAt < new Date();
      if (expired) return { finish: true, expired: true };

      const order = attempt.questionOrder as unknown as StoredOrder;
      const block = order.blocks[order.blocks.length - 1]!;
      const served = new Set(block.questionIds);
      const answered = new Set(dto.answers.map((a) => a.questionId));
      if (answered.size !== dto.answers.length || answered.size !== served.size || [...answered].some((id) => !served.has(id))) {
        throw new ConflictException({ message: 'Answers do not match the current block', code: 'placement.blockMismatch' });
      }

      const options = await tx.questionOption.findMany({
        where: { questionId: { in: block.questionIds } },
        select: { id: true, questionId: true, isCorrect: true },
      });
      const byId = new Map(options.map((o) => [o.id, o]));
      let correct = 0;
      const rows = dto.answers.map((a) => {
        const opt = a.optionId ? byId.get(a.optionId) : undefined;
        if (a.optionId && (!opt || opt.questionId !== a.questionId)) {
          throw new ConflictException({ message: 'Option does not belong to question', code: 'placement.badOption' });
        }
        const ok = !!opt?.isCorrect;
        if (ok) correct++;
        return { attemptId, questionId: a.questionId, response: { optionId: a.optionId }, isCorrect: ok, points: ok ? 1 : 0 };
      });
      await tx.examAnswer.createMany({ data: rows });

      block.correct = correct;
      block.total = block.questionIds.length;
      const scores = order.blocks as PlacementBlockScore[];
      const next = nextPlacementLevel(scores);
      if (next) order.blocks.push(await this.drawBlock(next, tx));
      await tx.examAttempt.update({ where: { id: attemptId }, data: { questionOrder: order as object } });
      return { finish: !next, expired: false, order, deadlineAt: attempt.deadlineAt! };
    });

    if (outcome.finish) return this.finish(attemptId, userId, outcome.expired);
    return this.inProgressState(attemptId, outcome.order!, outcome.deadlineAt!);
  }

  /* ---------------------------------------------------------------- */

  private findActive(userId: string) {
    return this.db.examAttempt.findFirst({
      where: { userId, status: 'IN_PROGRESS', exam: { slug: PLACEMENT_EXAM_SLUG } },
      orderBy: { startedAt: 'desc' },
    });
  }

  private async drawBlock(level: CefrLevel, tx: Tx | PrismaService['client'] = this.db): Promise<StoredBlock> {
    const pool = await tx.question.findMany({
      where: { level, status: 'PUBLISHED', tags: { has: PLACEMENT_EXAM_SLUG } },
      select: { id: true },
    });
    // Fisher–Yates with a CSPRNG, then take a block.
    const ids = pool.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    return { level, questionIds: ids.slice(0, PLACEMENT_BLOCK_SIZE) };
  }

  private async inProgressState(attemptId: string, order: StoredOrder, deadlineAt: Date): Promise<PlacementState> {
    const block = order.blocks[order.blocks.length - 1]!;
    const questions = await this.db.question.findMany({
      where: { id: { in: block.questionIds } },
      select: { id: true, prompt: true, data: true, skill: true, options: { select: { id: true, text: true } } },
    });
    const byId = new Map(questions.map((q) => [q.id, q]));
    // Stable per-attempt option order: reloading the page does not reshuffle.
    const rank = (id: string) => createHash('sha256').update(attemptId + id).digest('hex');
    const served: PlacementQuestion[] = block.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is NonNullable<typeof q> => !!q)
      .map((q) => ({
        id: q.id,
        prompt: q.prompt,
        passage: (q.data as { passage?: string } | null)?.passage ?? null,
        skill: q.skill as Skill,
        options: [...q.options].sort((a, b) => rank(a.id).localeCompare(rank(b.id))).map((o) => ({ id: o.id, text: o.text })),
      }));
    return {
      status: 'in_progress',
      attemptId,
      level: block.level,
      blockIndex: CEFR_LEVELS.indexOf(block.level),
      totalBlocks: CEFR_LEVELS.length,
      deadlineAt: deadlineAt.toISOString(),
      questions: served,
    };
  }

  private async finish(attemptId: string, userId: string, expired: boolean): Promise<PlacementState> {
    const attempt = await this.db.examAttempt.findUniqueOrThrow({ where: { id: attemptId } });
    const order = attempt.questionOrder as unknown as StoredOrder;
    // An unanswered block (time ran out) does not count.
    order.blocks = order.blocks.filter((b) => b.total !== undefined);
    const blocks = order.blocks as PlacementBlockScore[];
    const est = estimatePlacement(blocks);
    const now = new Date();
    const updated = await this.db.$transaction(async (tx) => {
      const a = await tx.examAttempt.update({
        where: { id: attemptId },
        data: {
          status: expired ? 'EXPIRED' : 'GRADED',
          questionOrder: order as object,
          submittedAt: now,
          rawScore: est.correct,
          maxScore: est.total,
          scorePct: est.total ? Math.round((est.correct / est.total) * 10000) / 100 : 0,
          estimatedCefr: est.level,
        },
      });
      await tx.profile.update({ where: { userId }, data: { currentLevel: est.level, placementCompletedAt: now } });
      return a;
    });
    this.audit.log('placement.completed', {
      actorId: userId,
      entityType: 'exam_attempt',
      entityId: attemptId,
      metadata: { level: est.level, correct: est.correct, total: est.total, expired },
    });
    return { status: 'done', result: this.toResult(updated) };
  }

  private toResult(a: { id: string; questionOrder: unknown; submittedAt: Date | null }): PlacementResult {
    const blocks = ((a.questionOrder as StoredOrder).blocks ?? [])
      .filter((b) => b.total !== undefined)
      .map((b) => ({ level: b.level, correct: b.correct!, total: b.total! }));
    return { attemptId: a.id, estimate: estimatePlacement(blocks), blocks, completedAt: (a.submittedAt ?? new Date()).toISOString() };
  }
}
