import { createHash } from 'node:crypto';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  CEFR_LEVELS,
  computeUnlocks,
  countWords,
  normalizeAnswer,
  toLocalIsoDate,
  type CefrLevel,
  type ClientQuestion,
  type ClientQuestionType,
  type CompleteLessonDto,
  type CompleteLessonResult,
  type ExerciseAttemptDto,
  type ExerciseResult,
  type I18nText,
  type LearningPathResponse,
  type LessonBlock,
  type LessonKind,
  type LessonView,
  type PathCourse,
  type Skill,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { BillingService } from '../billing/billing.service.js';
import { GamificationService } from '../gamification/gamification.service.js';

type QuestionData = { answers?: string[]; answer?: string; minWords?: number } | null;

const lessonKind = (t: string): LessonKind => (t === 'STUDENT_BOOK' ? 'READING' : (t as LessonKind));
const seededRank = (seed: string, v: string) => createHash('sha256').update(seed + v).digest('hex');

/**
 * Learning path + lesson player. Everything that decides access or a score
 * is computed here from the database: the browser never receives answers
 * before submitting, and locked lessons cannot be opened or completed.
 */
@Injectable()
export class LearningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
    private readonly billing: BillingService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  /* ---------------------------- path ---------------------------- */

  async getPath(userId: string): Promise<LearningPathResponse> {
    const profile = await this.db.profile.findUnique({ where: { userId }, select: { currentLevel: true } });
    const courses = await this.db.course.findMany({
      where: { status: 'PUBLISHED', OR: [{ isDemo: false }, { enrollments: { some: { userId } } }] },
      orderBy: [{ level: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        level: true,
        units: {
          where: { status: 'PUBLISHED' },
          orderBy: { number: 'asc' },
          include: {
            lessons: {
              where: { status: 'PUBLISHED' },
              orderBy: { sortOrder: 'asc' },
              include: { progress: { where: { userId } } },
            },
          },
        },
      },
    });

    const gated = this.billing.paywallActive() && !(await this.billing.hasPaidAccess(userId));
    const reach = CEFR_LEVELS.indexOf(profile?.currentLevel ?? 'A1');
    let prevCompleted = false;
    const out: PathCourse[] = [];
    for (const c of courses) {
      const open = c.isDemo || CEFR_LEVELS.indexOf(c.level.code) <= reach || prevCompleted;
      const units = c.units.map((u) => ({
        id: u.id,
        lessons: u.lessons.map((l) => ({ id: l.id, isUnitTest: l.type === 'REVIEW', completed: !!l.progress[0]?.completedAt })),
      }));
      const { unitState, lessonLocked, courseCompleted } = computeUnlocks(open, units);
      if (!c.isDemo) prevCompleted = courseCompleted;
      out.push({
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        level: c.level.code,
        locked: !open,
        completed: courseCompleted,
        units: c.units.map((u, ui) => {
          // Free plan: unit 1 of every course (demo courses are always free).
          const requiresPlan = gated && !c.isDemo && ui > 0;
          return {
            id: u.id,
            number: u.number,
            title: u.title,
            description: u.description,
            passScore: u.passScore,
            locked: unitState.get(u.id)!.locked,
            requiresPlan,
            passed: unitState.get(u.id)!.passed,
            lessons: u.lessons.map((l) => ({
              id: l.id,
              title: l.title,
              type: lessonKind(l.type),
              skill: l.primarySkill as Skill,
              estimatedMinutes: l.estimatedMinutes,
              locked: requiresPlan || lessonLocked.get(l.id)!,
              completed: !!l.progress[0]?.completedAt,
              score: l.progress[0]?.score == null ? null : Number(l.progress[0].score),
            })),
          };
        }),
      });
    }
    return { currentLevel: profile?.currentLevel ?? null, courses: out };
  }

  /** Locates a lesson in the learner's path; throws if missing or locked. */
  private async locate(userId: string, lessonId: string) {
    const path = await this.getPath(userId);
    for (const course of path.courses) {
      const flat = course.units.flatMap((u) => u.lessons.map((l) => ({ l, u })));
      const idx = flat.findIndex((x) => x.l.id === lessonId);
      if (idx === -1) continue;
      const { l, u } = flat[idx]!;
      if (u.requiresPlan) throw new ForbiddenException({ message: 'Unit requires a paid plan', code: 'lesson.requiresPlan' });
      if (l.locked) throw new ForbiddenException({ message: 'Lesson is locked', code: 'lesson.locked' });
      return { course, unit: u, lesson: l, next: flat[idx + 1]?.l ?? null, flat };
    }
    throw new NotFoundException({ message: 'Lesson not found', code: 'lesson.notFound' });
  }

  /* ---------------------------- lesson ---------------------------- */

  async getLesson(userId: string, lessonId: string): Promise<LessonView> {
    const { course, unit, next } = await this.locate(userId, lessonId);
    const lesson = await this.db.lesson.findUniqueOrThrow({
      where: { id: lessonId },
      include: {
        contents: { orderBy: { sortOrder: 'asc' } },
        exercises: {
          where: { status: 'PUBLISHED' },
          orderBy: { sortOrder: 'asc' },
          include: {
            questions: { orderBy: { sortOrder: 'asc' }, include: { question: { include: { options: { orderBy: { sortOrder: 'asc' } } } } } },
            attempts: { where: { userId }, orderBy: { scorePct: 'desc' }, take: 1, select: { scorePct: true } },
          },
        },
        progress: { where: { userId } },
      },
    });

    return {
      id: lesson.id,
      title: lesson.title,
      type: lessonKind(lesson.type),
      skill: lesson.primarySkill as Skill,
      objective: lesson.objective,
      estimatedMinutes: lesson.estimatedMinutes,
      xpReward: lesson.xpReward,
      isUnitTest: lesson.type === 'REVIEW',
      unit: { id: unit.id, number: unit.number, title: unit.title, passScore: unit.passScore },
      course: { slug: course.slug, title: course.title, level: course.level as CefrLevel },
      blocks: lesson.contents.map((c) => ({ ...(c.body as object), type: c.blockType }) as LessonBlock),
      exercises: lesson.exercises.map((e) => ({
        id: e.id,
        title: e.title,
        instructions: e.instructions,
        best: e.attempts[0] ? { scorePct: Number(e.attempts[0].scorePct) } : null,
        questions: e.questions.map(({ question: q }) => this.toClientQuestion(q)),
      })),
      progress: {
        completed: !!lesson.progress[0]?.completedAt,
        score: lesson.progress[0]?.score == null ? null : Number(lesson.progress[0].score),
      },
      nextLessonId: next?.id ?? null,
    };
  }

  private toClientQuestion(q: { id: string; type: string; prompt: string; data: unknown; options: { id: string; text: string }[] }): ClientQuestion {
    const type = q.type as ClientQuestionType;
    const data = q.data as QuestionData;
    const base: ClientQuestion = { id: q.id, type, prompt: q.prompt };
    if (type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE_NOT_GIVEN') {
      base.options = [...q.options].map((o) => ({ id: o.id, text: o.text }));
      if (type === 'MULTIPLE_CHOICE') base.options.sort((a, b) => seededRank(q.id, a.id).localeCompare(seededRank(q.id, b.id)));
    }
    if (type === 'ORDERING' && data?.answer) {
      // Stable shuffle; guarantee the shown order differs from the answer.
      const words = data.answer.split(/\s+/);
      let tokens = [...words].sort((a, b) => seededRank(q.id, a).localeCompare(seededRank(q.id, b)));
      if (tokens.join(' ') === data.answer && tokens.length > 1) tokens = [...tokens.slice(1), tokens[0]!];
      base.tokens = tokens;
    }
    if (type === 'OPEN_WRITING') base.minWords = data?.minWords ?? 30;
    return base;
  }

  /* ---------------------------- attempts ---------------------------- */

  async attempt(userId: string, lessonId: string, exerciseId: string, dto: ExerciseAttemptDto): Promise<ExerciseResult> {
    const { course } = await this.locate(userId, lessonId);
    const exercise = await this.db.exercise.findFirst({
      where: { id: exerciseId, lessonId, status: 'PUBLISHED' },
      include: { questions: { orderBy: { sortOrder: 'asc' }, include: { question: { include: { options: true } } } } },
    });
    if (!exercise) throw new NotFoundException({ message: 'Exercise not found', code: 'exercise.notFound' });

    const questions = exercise.questions.map((x) => x.question);
    const ids = new Set(questions.map((q) => q.id));
    const answered = new Map(dto.answers.map((a) => [a.questionId, a.value]));
    if (answered.size !== dto.answers.length || answered.size !== ids.size || [...answered.keys()].some((k) => !ids.has(k))) {
      throw new ConflictException({ message: 'Answers do not match the exercise', code: 'exercise.mismatch' });
    }

    const items = questions.map((q) => {
      const value = answered.get(q.id) ?? null;
      const data = q.data as QuestionData;
      const explanation: I18nText | undefined = q.explanation
        ? { en: q.explanation, uz: q.explanationUz ?? q.explanation, ru: q.explanationRu ?? q.explanation }
        : undefined;
      let correct = false;
      let expected: string | undefined;
      switch (q.type) {
        case 'MULTIPLE_CHOICE':
        case 'TRUE_FALSE_NOT_GIVEN': {
          const right = q.options.find((o) => o.isCorrect);
          correct = !!right && value === right.id;
          expected = right?.text;
          break;
        }
        case 'GAP_FILL': {
          const accepted = (data?.answers ?? []).map(normalizeAnswer);
          correct = value != null && accepted.includes(normalizeAnswer(value));
          expected = data?.answers?.[0];
          break;
        }
        case 'ORDERING': {
          correct = value != null && !!data?.answer && normalizeAnswer(value) === normalizeAnswer(data.answer);
          expected = data?.answer;
          break;
        }
        case 'OPEN_WRITING':
          correct = value != null && countWords(value) >= (data?.minWords ?? 30);
          break;
        case 'SPEAKING_RESPONSE':
          correct = value === 'done';
          break;
      }
      return { questionId: q.id, correct, expected, explanation };
    });

    const correct = items.filter((i) => i.correct).length;
    const total = items.length;
    const scorePct = Math.round((correct / total) * 10000) / 100;

    await this.db.$transaction(async (tx) => {
      await tx.exerciseAttempt.create({
        data: { userId, exerciseId, answers: dto.answers as object, correct, total, scorePct, durationSec: dto.durationSec },
      });
      const [done, all] = await Promise.all([
        tx.exercise.count({ where: { lessonId, status: 'PUBLISHED', attempts: { some: { userId } } } }),
        tx.exercise.count({ where: { lessonId, status: 'PUBLISHED' } }),
      ]);
      const pct = Math.min(95, Math.round((done / Math.max(1, all)) * 95));
      await tx.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        create: { userId, lessonId, progressPercent: pct },
        update: { lastActivityAt: new Date(), progressPercent: { set: pct } },
      });
      await tx.enrollment.upsert({
        where: { userId_courseId: { userId, courseId: course.id } },
        create: { userId, courseId: course.id },
        update: {},
      });
    });

    return { exerciseId, correct, total, scorePct, items };
  }

  /* ---------------------------- completion ---------------------------- */

  async complete(userId: string, lessonId: string, dto: CompleteLessonDto, now = new Date()): Promise<CompleteLessonResult> {
    const { unit, next, course } = await this.locate(userId, lessonId);
    const lesson = await this.db.lesson.findUniqueOrThrow({
      where: { id: lessonId },
      include: {
        exercises: {
          where: { status: 'PUBLISHED' },
          include: { attempts: { where: { userId }, orderBy: { scorePct: 'desc' }, take: 1, select: { scorePct: true } } },
        },
        progress: { where: { userId } },
      },
    });
    if (lesson.exercises.some((e) => e.attempts.length === 0)) {
      throw new ConflictException({ message: 'Finish every exercise first', code: 'lesson.incomplete' });
    }
    const score = lesson.exercises.length
      ? Math.round(lesson.exercises.reduce((s, e) => s + Number(e.attempts[0]!.scorePct), 0) / lesson.exercises.length)
      : 100;
    const isTest = lesson.type === 'REVIEW';
    const passed = !isTest || score >= unit.passScore;
    const prev = lesson.progress[0];
    const firstCompletion = passed && !prev?.completedAt;
    // Partial minutes round up, so a finished lesson always counts as a study day.
    const minutes = Math.ceil(dto.timeSpentSec / 60);
    const bestScore = Math.max(score, prev?.score == null ? 0 : Number(prev.score));

    const profile = await this.db.profile.findUniqueOrThrow({ where: { userId }, select: { timezone: true, dailyGoalMinutes: true } });
    const date = new Date(`${toLocalIsoDate(now, profile.timezone)}T00:00:00Z`);
    const xp = firstCompletion ? lesson.xpReward : 0;

    await this.db.$transaction(async (tx) => {
      await tx.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        create: {
          userId,
          lessonId,
          score: bestScore,
          timeSpentSec: dto.timeSpentSec,
          progressPercent: passed ? 100 : 95,
          completedAt: passed ? now : null,
        },
        update: {
          score: bestScore,
          timeSpentSec: { increment: dto.timeSpentSec },
          lastActivityAt: now,
          ...(passed ? { progressPercent: 100 } : {}),
          ...(firstCompletion ? { completedAt: now } : {}),
        },
      });
      if (firstCompletion) {
        await tx.xpEvent.createMany({
          data: [{ userId, reason: 'LESSON_COMPLETED', amount: lesson.xpReward, sourceType: 'lesson', sourceId: lessonId }],
          skipDuplicates: true,
        });
        const skill = await tx.skillScore.findUnique({ where: { userId_skill: { userId, skill: lesson.primarySkill } } });
        const samples = (skill?.samples ?? 0) + 1;
        const avg = Math.round(((skill?.score ?? 0) * (samples - 1) + score) / samples);
        await tx.skillScore.upsert({
          where: { userId_skill: { userId, skill: lesson.primarySkill } },
          create: { userId, skill: lesson.primarySkill, score: avg, samples },
          update: { score: avg, samples },
        });
      }
      const day = await tx.dailyActivity.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, minutes, lessonsCompleted: firstCompletion ? 1 : 0, xp },
        update: { minutes: { increment: minutes }, lessonsCompleted: { increment: firstCompletion ? 1 : 0 }, xp: { increment: xp } },
      });
      if (!day.goalMet && day.minutes >= profile.dailyGoalMinutes) {
        await tx.dailyActivity.update({ where: { userId_date: { userId, date } }, data: { goalMet: true } });
      }
      await tx.studySession.create({
        data: { userId, activity: 'lesson', refId: lessonId, startedAt: new Date(now.getTime() - dto.timeSpentSec * 1000), endedAt: now, activeSec: dto.timeSpentSec },
      });
      if (firstCompletion) await tx.enrollment.upsert({ where: { userId_courseId: { userId, courseId: course.id } }, create: { userId, courseId: course.id }, update: {} });
    });

    const after = await this.getPath(userId);
    const unitAfter = after.courses.flatMap((c) => c.units).find((u) => u.id === unit.id);
    if (after.courses.find((c) => c.id === course.id)?.completed) {
      await this.db.enrollment.updateMany({ where: { userId, courseId: course.id, completedAt: null }, data: { completedAt: now } });
    }
    const achievements = await this.gamification.sync(userId, now);
    return {
      completed: passed,
      passed,
      score,
      passScore: isTest ? unit.passScore : null,
      xpAwarded: xp,
      unitPassed: !!unitAfter?.passed,
      nextLessonId: passed ? (next?.id ?? null) : null,
      achievements,
    };
  }
}
