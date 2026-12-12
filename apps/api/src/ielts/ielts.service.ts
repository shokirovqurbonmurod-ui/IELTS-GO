import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  countWords, listeningBand, normalizeAnswer, toLocalIsoDate,
  type MockGroupView, type MockPartView, type MockQuestionView, type MockResult, type MockSession, type MockSubmitDto, type MockTestSummary,
} from '@ea/shared';
import type { Prisma } from '@ea/database';
import { PrismaService } from '../prisma/prisma.service.js';

/** XP for finishing a full test, once per test. */
const FINISH_XP = 40;
/** Answers sent a little after the deadline (slow network, auto-submit) are still accepted. */
const GRACE_MS = 2 * 60_000;

type SectionMeta = { title: string; preview: number; groups: MockGroupView[] };
type QData = { n?: number; answers?: string[]; maxWords?: number; match?: boolean } | null;

const examInclude = {
  sections: {
    orderBy: { sortOrder: 'asc' },
    include: { questions: { orderBy: { sortOrder: 'asc' }, include: { question: { include: { options: { orderBy: { sortOrder: 'asc' } } } } } } },
  },
} satisfies Prisma.ExamInclude;
type ExamFull = Prisma.ExamGetPayload<{ include: typeof examInclude }>;
type QuestionFull = ExamFull['sections'][number]['questions'][number]['question'];

/** Strips what candidates often add around an answer: currency signs, trailing full stops, quotes. */
function clean(v: string) {
  return normalizeAnswer(v.replace(/^[£$€]\s*/, '').replace(/^["']|["']$/g, ''));
}

function parseScript(script: string) {
  return script
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^([A-Z][A-Z .'-]{0,30}):\s*(.+)$/.exec(l);
      return m ? { speaker: m[1]!, text: m[2]! } : { speaker: '', text: l };
    });
}

function kindOf(q: QuestionFull): 'gap' | 'mc' | 'match' {
  if (q.type === 'GAP_FILL') return 'gap';
  return (q.data as QData)?.match ? 'match' : 'mc';
}

/**
 * Full IELTS-format listening tests: four parts played once, 40 questions, a timed review at the end.
 * The band is an estimate from public raw-score ranges, never an official result.
 */
@Injectable()
export class IeltsService {
  constructor(private readonly prisma: PrismaService) {}
  private get db() {
    return this.prisma.client;
  }

  private readonly where = { family: 'IELTS', instructions: 'listening', status: 'PUBLISHED', isDemo: false } as const;

  async list(userId: string): Promise<MockTestSummary[]> {
    const now = Date.now();
    const exams = await this.db.exam.findMany({
      where: this.where,
      orderBy: { slug: 'asc' },
      include: {
        sections: { select: { _count: { select: { questions: true } } } },
        attempts: { where: { userId }, orderBy: { startedAt: 'desc' }, include: { ielts: { select: { listeningBand: true } } } },
      },
    });
    return exams.map((e) => {
      const done = e.attempts.filter((a) => a.status === 'SUBMITTED' && a.ielts?.listeningBand != null);
      const last = done[0];
      return {
        slug: e.slug,
        title: e.title,
        parts: e.sections.length,
        questions: e.sections.reduce((s, x) => s + x._count.questions, 0),
        attempts: done.length,
        bestBand: done.length ? Math.max(...done.map((a) => Number(a.ielts!.listeningBand))) : null,
        last: last ? { band: Number(last.ielts!.listeningBand), raw: Number(last.rawScore), at: last.submittedAt!.toISOString() } : null,
        inProgress: e.attempts.some((a) => a.status === 'IN_PROGRESS' && a.deadlineAt && a.deadlineAt.getTime() + GRACE_MS > now),
      };
    });
  }

  private async loadExam(where: Prisma.ExamWhereInput) {
    return this.db.exam.findFirst({ where: { ...this.where, ...where }, include: examInclude });
  }

  private async scripts(exam: ExamFull) {
    const ids = exam.sections.map((s) => s.listeningId).filter((x): x is string => !!x);
    const tasks = await this.db.listeningTask.findMany({ where: { id: { in: ids } }, include: { audio: { select: { transcript: true } } } });
    const byId = new Map(tasks.map((t) => [t.id, parseScript(t.audio.transcript ?? '')]));
    return (sectionListening: string | null) => (sectionListening ? (byId.get(sectionListening) ?? []) : []);
  }

  private questionView(q: QuestionFull, groups: MockGroupView[]): MockQuestionView {
    const data = q.data as QData;
    const n = data?.n ?? 0;
    const kind = kindOf(q);
    const group = groups.find((g) => n >= g.from && n <= g.to);
    return {
      id: q.id,
      n,
      kind,
      prompt: q.prompt,
      ...(kind === 'gap'
        ? { maxWords: data?.maxWords ?? group?.maxWords ?? 1 }
        : { options: q.options.map((o) => ({ id: o.id, letter: o.label, text: kind === 'match' ? (group?.letters?.find((l) => l.letter === o.label)?.text ?? '') : o.text })) }),
    };
  }

  private async session(exam: ExamFull, attempt: { id: string; startedAt: Date; deadlineAt: Date | null }): Promise<MockSession> {
    const lines = await this.scripts(exam);
    const parts: MockPartView[] = exam.sections.map((s, i) => {
      const meta = (s.meta ?? { title: s.title, preview: 30, groups: [] }) as unknown as SectionMeta;
      return {
        number: i + 1,
        title: meta.title,
        preview: meta.preview,
        lines: lines(s.listeningId),
        groups: meta.groups,
        questions: s.questions.map((l) => this.questionView(l.question, meta.groups)),
      };
    });
    return { attemptId: attempt.id, slug: exam.slug, title: exam.title, startedAt: attempt.startedAt.toISOString(), deadlineAt: attempt.deadlineAt!.toISOString(), parts };
  }

  async start(userId: string, slug: string, now = new Date()): Promise<MockSession> {
    const exam = await this.loadExam({ slug });
    if (!exam) throw new NotFoundException({ message: 'Test not found', code: 'ielts.notFound' });
    const open = await this.db.examAttempt.findFirst({ where: { userId, examId: exam.id, status: 'IN_PROGRESS' }, orderBy: { startedAt: 'desc' } });
    if (open?.deadlineAt && open.deadlineAt.getTime() > now.getTime()) return this.session(exam, open);
    if (open) await this.db.examAttempt.update({ where: { id: open.id }, data: { status: 'EXPIRED' } });
    const ids = exam.sections.flatMap((s) => s.questions.map((q) => q.questionId));
    if (!ids.length) throw new ConflictException({ message: 'No questions', code: 'ielts.empty' });
    const attempt = await this.db.examAttempt.create({
      data: { userId, examId: exam.id, questionOrder: ids, startedAt: now, deadlineAt: new Date(now.getTime() + (exam.timeLimitMin ?? 45) * 60_000), maxScore: ids.length },
    });
    return this.session(exam, attempt);
  }

  /** Abandons the current attempt (the candidate chose to leave the test). */
  async abandon(userId: string, attemptId: string) {
    const r = await this.db.examAttempt.updateMany({ where: { id: attemptId, userId, status: 'IN_PROGRESS' }, data: { status: 'EXPIRED' } });
    if (!r.count) throw new NotFoundException({ message: 'Attempt not found', code: 'ielts.attempt' });
  }

  private grade(q: QuestionFull, value: string | null) {
    const data = q.data as QData;
    const kind = kindOf(q);
    if (kind === 'gap') {
      const accepted = (data?.answers ?? []).map(clean);
      const right = value != null && value.trim() !== '' && accepted.includes(clean(value));
      // In the real test an answer over the word limit is marked wrong, even if it contains the right word.
      const tooLong = value != null && countWords(value) > (data?.maxWords ?? 1);
      return { correct: right && !tooLong, tooLong: tooLong || undefined, expected: data?.answers?.[0] ?? '', given: value };
    }
    const right = q.options.find((o) => o.isCorrect);
    const chosen = q.options.find((o) => o.id === value);
    return {
      correct: !!right && value === right.id,
      tooLong: undefined,
      expected: right ? (kind === 'mc' ? `${right.label} — ${right.text}` : right.label) : '',
      given: chosen ? chosen.label : null,
    };
  }

  private async result(exam: ExamFull, attempt: { id: string; submittedAt: Date | null }, given: Map<string, string | null>, xp: number): Promise<MockResult> {
    const lines = await this.scripts(exam);
    const items = exam.sections.flatMap((s, si) =>
      s.questions.map((l) => {
        const g = this.grade(l.question, given.get(l.questionId) ?? null);
        return { questionId: l.questionId, n: (l.question.data as QData)?.n ?? 0, part: si + 1, prompt: l.question.prompt, given: g.given, correct: g.correct, expected: g.expected, kind: kindOf(l.question), ...(g.tooLong ? { tooLong: true } : {}) };
      }),
    );
    const raw = items.filter((i) => i.correct).length;
    const types = (['gap', 'mc', 'match'] as const)
      .map((kind) => ({ kind, correct: items.filter((i) => i.kind === kind && i.correct).length, total: items.filter((i) => i.kind === kind).length }))
      .filter((t) => t.total);
    return {
      attemptId: attempt.id,
      slug: exam.slug,
      title: exam.title,
      raw,
      total: items.length,
      band: listeningBand(raw, items.length),
      submittedAt: (attempt.submittedAt ?? new Date()).toISOString(),
      parts: exam.sections.map((s, si) => {
        const mine = items.filter((i) => i.part === si + 1);
        return { number: si + 1, title: ((s.meta ?? {}) as Partial<SectionMeta>).title ?? s.title, correct: mine.filter((i) => i.correct).length, total: mine.length };
      }),
      types,
      items: items.map(({ kind: _k, ...i }) => i),
      transcript: exam.sections.map((s, si) => ({ number: si + 1, lines: lines(s.listeningId) })),
      xp,
    };
  }

  async submit(userId: string, attemptId: string, dto: MockSubmitDto, now = new Date()): Promise<MockResult> {
    const attempt = await this.db.examAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt || attempt.userId !== userId) throw new NotFoundException({ message: 'Attempt not found', code: 'ielts.attempt' });
    const exam = await this.loadExam({ id: attempt.examId });
    if (!exam) throw new NotFoundException({ message: 'Attempt not found', code: 'ielts.attempt' });
    if (attempt.status !== 'IN_PROGRESS') throw new ConflictException({ message: 'Already submitted', code: 'ielts.submitted' });
    if (attempt.deadlineAt && now.getTime() > attempt.deadlineAt.getTime() + GRACE_MS) {
      await this.db.examAttempt.update({ where: { id: attemptId }, data: { status: 'EXPIRED' } });
      throw new ForbiddenException({ message: 'Time is up', code: 'ielts.expired' });
    }
    const allowed = new Set(attempt.questionOrder as string[]);
    if (dto.answers.some((a) => !allowed.has(a.questionId))) throw new ConflictException({ message: 'Answers do not match the test', code: 'ielts.mismatch' });
    const given = new Map(dto.answers.map((a) => [a.questionId, a.value]));

    const draft = await this.result(exam, { id: attemptId, submittedAt: now }, given, 0);
    const profile = await this.db.profile.findUnique({ where: { userId }, select: { timezone: true } });
    const date = new Date(`${toLocalIsoDate(now, profile?.timezone ?? 'Asia/Tashkent')}T00:00:00Z`);
    const minutes = Math.max(1, Math.round((now.getTime() - attempt.startedAt.getTime()) / 60_000));
    const scorePct = Math.round((draft.raw / Math.max(1, draft.total)) * 10000) / 100;

    let xp = 0;
    await this.db.$transaction(async (tx) => {
      // Only one submit wins, even if the browser sends it twice.
      const r = await tx.examAttempt.updateMany({
        where: { id: attemptId, status: 'IN_PROGRESS' },
        data: { status: 'SUBMITTED', submittedAt: now, rawScore: draft.raw, maxScore: draft.total, scorePct },
      });
      if (!r.count) throw new ConflictException({ message: 'Already submitted', code: 'ielts.submitted' });
      await tx.examAnswer.createMany({
        data: draft.items.map((i) => ({ attemptId, questionId: i.questionId, response: { value: given.get(i.questionId) ?? null }, isCorrect: i.correct, points: i.correct ? 1 : 0 })),
      });
      await tx.ieltsAssessment.create({ data: { attemptId, listeningBand: draft.band, isEstimate: true } });
      const x = await tx.xpEvent.createMany({ data: [{ userId, reason: 'EXAM_PASSED', amount: FINISH_XP, sourceType: 'ielts', sourceId: exam.id }], skipDuplicates: true });
      xp = x.count * FINISH_XP;
      const s = await tx.skillScore.findUnique({ where: { userId_skill: { userId, skill: 'LISTENING' } } });
      const samples = (s?.samples ?? 0) + 1;
      const score = Math.round(((s?.score ?? 0) * (samples - 1) + scorePct) / samples);
      await tx.skillScore.upsert({ where: { userId_skill: { userId, skill: 'LISTENING' } }, create: { userId, skill: 'LISTENING', score, samples }, update: { score, samples } });
      await tx.dailyActivity.upsert({ where: { userId_date: { userId, date } }, create: { userId, date, minutes, xp }, update: { minutes: { increment: minutes }, xp: { increment: xp } } });
    });
    return { ...draft, xp };
  }

  /** A submitted attempt, for the result page. Only its owner can open it. */
  async attempt(userId: string, attemptId: string): Promise<MockResult> {
    const attempt = await this.db.examAttempt.findUnique({ where: { id: attemptId }, include: { answers: true } });
    if (!attempt || attempt.userId !== userId || attempt.status !== 'SUBMITTED') throw new NotFoundException({ message: 'Attempt not found', code: 'ielts.attempt' });
    const exam = await this.loadExam({ id: attempt.examId });
    if (!exam) throw new NotFoundException({ message: 'Attempt not found', code: 'ielts.attempt' });
    const given = new Map(attempt.answers.map((a) => [a.questionId, ((a.response ?? {}) as { value?: string | null }).value ?? null]));
    return this.result(exam, attempt, given, 0);
  }
}
