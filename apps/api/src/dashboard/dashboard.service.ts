import { Injectable, NotFoundException } from '@nestjs/common';
import { addDays, computeStreak, SKILLS, toLocalIsoDate, type DashboardResponse, type Skill } from '@ea/shared';
import { GamificationService } from '../gamification/gamification.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const firstName = (full: string) => full.trim().split(/\s+/)[0] ?? full;

/**
 * Aggregates the student dashboard from real records only.
 * When a student has no activity, the response contains zeros/empty arrays
 * and the UI renders empty states — nothing is invented.
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  async getForUser(userId: string, now = new Date()): Promise<DashboardResponse> {
    const db = this.prisma.client;
    await this.gamification.sync(userId, now); // applies streak freezes before the streak is shown
    const profile = await db.profile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Profile not found');

    const today = toLocalIsoDate(now, profile.timezone);
    const weekStart = addDays(today, -6);

    const frozen = await db.streakFreezeUse.findMany({ where: { userId, date: { gte: new Date(`${addDays(today, -400)}T00:00:00Z`) } }, select: { date: true } });
    const [activity, xpTotal, enrollments, skillRows, completedCount, inProgress] = await Promise.all([
      db.dailyActivity.findMany({
        where: { userId, date: { gte: new Date(`${addDays(today, -400)}T00:00:00Z`) } },
        orderBy: { date: 'asc' },
      }),
      db.xpEvent.aggregate({ where: { userId }, _sum: { amount: true } }),
      db.enrollment.findMany({
        where: { userId, isActive: true, course: { status: 'PUBLISHED' } },
        include: { course: { include: { level: true } } },
      }),
      db.skillScore.findMany({ where: { userId } }),
      db.lessonProgress.count({ where: { userId, completedAt: { not: null } } }),
      db.lessonProgress.findFirst({
        where: { userId, completedAt: null, lesson: { status: 'PUBLISHED' } },
        orderBy: { lastActivityAt: 'desc' },
        include: { lesson: { include: { unit: { include: { course: { include: { level: true } } } } } } },
      }),
    ]);

    const days = activity.map((a) => ({ date: isoDate(a.date), minutes: a.minutes, lessons: a.lessonsCompleted, xp: a.xp, wordsLearned: a.wordsLearned }));
    const byDate = new Map(days.map((d) => [d.date, d]));
    const todayRow = byDate.get(today);

    const weekly = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekStart, i);
      const d = byDate.get(date);
      return { date, minutes: d?.minutes ?? 0, lessons: d?.lessons ?? 0, xp: d?.xp ?? 0 };
    });

    const courseIds = enrollments.map((e) => e.courseId);
    const pathLessons = courseIds.length
      ? await db.lesson.findMany({
          where: { status: 'PUBLISHED', unit: { courseId: { in: courseIds }, status: 'PUBLISHED' } },
          orderBy: [{ unit: { number: 'asc' } }, { sortOrder: 'asc' }],
          include: { unit: { include: { course: { include: { level: true } } } }, progress: { where: { userId } } },
        })
      : [];
    const notDone = pathLessons.filter((l) => !l.progress[0]?.completedAt);

    // Continue: the most recently touched unfinished lesson, else the first not-started one.
    const continueSource = inProgress?.lesson ?? notDone[0];
    const continueLearning: DashboardResponse['continueLearning'] = continueSource
      ? {
          lessonId: continueSource.id,
          lessonTitle: continueSource.title,
          unitTitle: continueSource.unit.title,
          unitNumber: continueSource.unit.number,
          courseTitle: continueSource.unit.course.title,
          level: continueSource.unit.course.level.code,
          progressPercent: inProgress?.lessonId === continueSource.id ? inProgress.progressPercent : 0,
        }
      : null;

    // Skills (all six, 0 when unmeasured). Recommend lessons targeting weakest skills first.
    const skillMap = new Map(skillRows.map((s) => [s.skill, s.score]));
    const skills = SKILLS.map((skill) => ({ skill, score: skillMap.get(skill) ?? 0 }));
    const weakness = (s: Skill) => skillMap.get(s) ?? 0;
    const recommended = notDone
      .filter((l) => l.id !== continueLearning?.lessonId)
      .slice(0, 8)
      .sort((a, b) => weakness(a.primarySkill) - weakness(b.primarySkill))
      .slice(0, 3)
      .map((l) => ({
        lessonId: l.id,
        title: l.title,
        skill: l.primarySkill,
        estimatedMinutes: l.estimatedMinutes,
        unitTitle: l.unit.title,
      }));

    // Vocabulary
    const [dueForReview, previewWords] = await Promise.all([
      db.studentWord.count({ where: { userId, nextReviewAt: { lte: now }, status: { not: 'NEW' } } }),
      db.vocabularyWord.findMany({
        where: {
          status: 'PUBLISHED',
          studentWords: { none: { userId } },
          ...(profile.currentLevel ? { level: { code: profile.currentLevel } } : {}),
        },
        orderBy: [{ frequencyRank: 'asc' }, { lemma: 'asc' }],
        take: 5,
        include: {
          translations: { where: { locale: profile.locale === 'en' ? 'uz' : profile.locale, isPrimary: true }, take: 1 },
          pronunciations: { where: { accent: 'UK' }, take: 1 },
        },
      }),
    ]);

    // Upcoming exams: global schedules or schedules for the student's classes.
    const schedules = await db.examSchedule.findMany({
      where: {
        closesAt: { gt: now },
        exam: { status: 'PUBLISHED' },
        OR: [{ classId: null }, { class: { members: { some: { userId } } } }],
      },
      orderBy: { opensAt: 'asc' },
      take: 3,
      include: { exam: true },
    });

    const xpThisWeek = weekly.reduce((s, d) => s + d.xp, 0);
    const minutesToday = todayRow?.minutes ?? 0;

    return {
      user: {
        fullName: profile.fullName,
        firstName: firstName(profile.fullName),
        currentLevel: profile.currentLevel,
        targetLevel: profile.targetLevel,
        placementCompleted: profile.placementCompletedAt !== null,
        onboarded: profile.onboardedAt !== null,
      },
      dailyGoal: { goalMinutes: profile.dailyGoalMinutes, minutesToday, completed: minutesToday >= profile.dailyGoalMinutes },
      streak: computeStreak(days, today, 1, frozen.map((f) => isoDate(f.date))),
      xp: { total: xpTotal._sum.amount ?? 0, thisWeek: xpThisWeek },
      weekly,
      lessons: { completed: completedCount, totalInPath: pathLessons.length },
      continueLearning,
      recommended,
      skills,
      dailyVocabulary: {
        goal: profile.dailyWordGoal,
        learnedToday: todayRow?.wordsLearned ?? 0,
        dueForReview,
        preview: previewWords.map((w) => ({
          id: w.id,
          word: w.lemma,
          ipa: w.pronunciations[0]?.ipa ?? null,
          partOfSpeech: w.partOfSpeech,
          translation: w.translations[0]?.translation ?? null,
        })),
      },
      upcomingExams: schedules.map((s) => ({ id: s.exam.id, title: s.exam.title, type: s.exam.type, scheduledAt: s.opensAt.toISOString() })),
      usesDemoContent: enrollments.some((e) => e.course.isDemo),
    };
  }
}
