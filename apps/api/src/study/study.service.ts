import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@ea/database';
import {
  CEFR_LEVELS,
  NEW_WORDS_PER_SESSION,
  addDays,
  nextSrs,
  toLocalIsoDate,
  type CefrLevel,
  type GrammarTopicDetail,
  type GrammarTopicSummary,
  type I18nText,
  type ProgressReport,
  type ReviewDto,
  type ReviewQueue,
  type ReviewResult,
  type VocabList,
  type VocabQuery,
  type VocabWord,
  type WordStatus,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';

/** XP for a correctly recalled word, at most once per word per day. */
const REVIEW_XP = 2;

const wordInclude = (userId: string) =>
  ({
    level: { select: { code: true } },
    translations: { where: { isPrimary: true }, select: { locale: true, translation: true } },
    pronunciations: { where: { accent: 'UK' }, take: 1, select: { ipa: true } },
    examples: { orderBy: { sortOrder: 'asc' }, take: 1, select: { sentence: true } },
    lessons: { take: 1, select: { lesson: { select: { unit: { select: { number: true, title: true, course: { select: { title: true } } } } } } } },
    studentWords: { where: { userId }, take: 1, select: { status: true, isSaved: true, nextReviewAt: true } },
  }) satisfies Prisma.VocabularyWordInclude;
type WordRow = Prisma.VocabularyWordGetPayload<{ include: ReturnType<typeof wordInclude> }>;

function toWord(w: WordRow): VocabWord {
  const sw = w.studentWords[0];
  const unit = w.lessons[0]?.lesson.unit;
  return {
    id: w.id,
    lemma: w.lemma,
    pos: w.partOfSpeech,
    ipa: w.pronunciations[0]?.ipa ?? null,
    uz: w.translations.find((t) => t.locale === 'uz')?.translation ?? null,
    ru: w.translations.find((t) => t.locale === 'ru')?.translation ?? null,
    example: w.examples[0]?.sentence ?? null,
    level: (w.level?.code as CefrLevel) ?? null,
    unit: unit ? { course: unit.course.title, number: unit.number, title: unit.title } : null,
    status: (sw?.status as WordStatus) ?? null,
    saved: sw?.isSaved ?? false,
    nextReviewAt: sw?.nextReviewAt?.toISOString() ?? null,
  };
}

/** Only real curriculum content (never demo rows). */
const LIVE = { status: 'PUBLISHED', isDemo: false } as const;

@Injectable()
export class StudyService {
  constructor(private readonly prisma: PrismaService) {}
  private get db() {
    return this.prisma.client;
  }

  /* ------------------------------ Grammar ------------------------------ */

  private topicInclude(userId: string) {
    return {
      level: { select: { code: true } },
      lessons: {
        take: 1,
        select: { lesson: { select: { id: true, title: true, status: true, unit: { select: { number: true } }, progress: { where: { userId }, select: { completedAt: true } } } } },
      },
    } satisfies Prisma.GrammarTopicInclude;
  }

  private summary(t: Prisma.GrammarTopicGetPayload<{ include: ReturnType<StudyService['topicInclude']> }>): GrammarTopicSummary {
    const l = t.lessons[0]?.lesson;
    return {
      slug: t.slug,
      title: t.title,
      summary: t.summary,
      level: t.level.code as CefrLevel,
      lesson: l && l.status === 'PUBLISHED' ? { id: l.id, title: l.title, unit: l.unit.number, completed: !!l.progress[0]?.completedAt } : null,
    };
  }

  async grammarTopics(userId: string): Promise<GrammarTopicSummary[]> {
    const rows = await this.db.grammarTopic.findMany({ where: LIVE, orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }], include: this.topicInclude(userId) });
    return rows.map((r) => this.summary(r));
  }

  async grammarTopic(userId: string, slug: string): Promise<GrammarTopicDetail> {
    const all = await this.db.grammarTopic.findMany({ where: LIVE, orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }], select: { slug: true, title: true } });
    const i = all.findIndex((x) => x.slug === slug);
    if (i < 0) throw new NotFoundException({ message: 'Topic not found', code: 'grammar.notFound' });
    const t = await this.db.grammarTopic.findUniqueOrThrow({ where: { slug }, include: this.topicInclude(userId) });
    const mistakes = (Array.isArray(t.commonMistakes) ? t.commonMistakes : []) as unknown as { wrong: string; right: string; why?: I18nText; why_uz?: string; why_ru?: string }[];
    return {
      ...this.summary(t),
      explanation: { en: t.explanationEn ?? '', uz: t.explanationUz ?? t.explanationEn ?? '', ru: t.explanationRu ?? t.explanationEn ?? '' },
      rules: (Array.isArray(t.rules) ? t.rules : []) as unknown as GrammarTopicDetail['rules'],
      mistakes: mistakes.map((m) => ({ wrong: m.wrong, right: m.right, why: m.why ?? { en: '', uz: m.why_uz ?? '', ru: m.why_ru ?? '' } })),
      prev: i > 0 ? all[i - 1]! : null,
      next: i < all.length - 1 ? all[i + 1]! : null,
    };
  }

  /* ------------------------------ Vocabulary ------------------------------ */

  async vocabulary(userId: string, q: VocabQuery): Promise<VocabList> {
    const now = new Date();
    const mine = { some: { userId, status: { not: 'NEW' as const } } };
    const filter: Prisma.VocabularyWordWhereInput =
      q.filter === 'new'
        ? { studentWords: { none: { userId, status: { not: 'NEW' } } } }
        : q.filter === 'learning'
          ? { studentWords: { some: { userId, status: { in: ['LEARNING', 'REVIEW'] } } } }
          : q.filter === 'mastered'
            ? { studentWords: { some: { userId, status: 'MASTERED' } } }
            : q.filter === 'saved'
              ? { studentWords: { some: { userId, isSaved: true } } }
              : {};
    const where: Prisma.VocabularyWordWhereInput = {
      ...LIVE,
      ...filter,
      ...(q.level ? { level: { code: q.level } } : {}),
      ...(q.q ? { OR: [{ lemma: { contains: q.q, mode: 'insensitive' } }, { translations: { some: { translation: { contains: q.q, mode: 'insensitive' } } } }] } : {}),
    };
    const [rows, total, started, mastered, due] = await Promise.all([
      this.db.vocabularyWord.findMany({ where, orderBy: [{ frequencyRank: 'asc' }, { lemma: 'asc' }], take: 500, include: wordInclude(userId) }),
      this.db.vocabularyWord.count({ where: LIVE }),
      this.db.vocabularyWord.count({ where: { ...LIVE, studentWords: mine } }),
      this.db.studentWord.count({ where: { userId, status: 'MASTERED', word: LIVE } }),
      this.db.studentWord.count({ where: { userId, status: { not: 'NEW' }, nextReviewAt: { lte: now }, word: LIVE } }),
    ]);
    return { words: rows.map(toWord), stats: { total, started, mastered, due } };
  }

  async reviewQueue(userId: string): Promise<ReviewQueue> {
    const now = new Date();
    const profile = await this.db.profile.findUnique({ where: { userId }, select: { currentLevel: true } });
    const reach = CEFR_LEVELS.slice(0, CEFR_LEVELS.indexOf(profile?.currentLevel ?? 'A1') + 1);
    const dueWhere = { ...LIVE, studentWords: { some: { userId, status: { not: 'NEW' as const }, nextReviewAt: { lte: now } } } };
    const [due, dueCount, fresh] = await Promise.all([
      this.db.vocabularyWord.findMany({ where: dueWhere, take: 30, include: wordInclude(userId) }),
      this.db.vocabularyWord.count({ where: dueWhere }),
      this.db.vocabularyWord.findMany({
        where: { ...LIVE, level: { code: { in: reach } }, OR: [{ studentWords: { none: { userId } } }, { studentWords: { some: { userId, status: 'NEW' } } }] },
        orderBy: [{ frequencyRank: 'asc' }, { lemma: 'asc' }],
        take: NEW_WORDS_PER_SESSION,
        include: wordInclude(userId),
      }),
    ]);
    due.sort((a, b) => +(a.studentWords[0]?.nextReviewAt ?? 0) - +(b.studentWords[0]?.nextReviewAt ?? 0));
    return { cards: [...due.map((w) => ({ ...toWord(w), isNew: false })), ...fresh.map((w) => ({ ...toWord(w), isNew: true }))], due: dueCount };
  }

  async review(userId: string, dto: ReviewDto, now = new Date()): Promise<ReviewResult> {
    const word = await this.db.vocabularyWord.findFirst({ where: { id: dto.wordId, ...LIVE }, select: { id: true } });
    if (!word) throw new NotFoundException({ message: 'Word not found', code: 'vocab.word' });
    const profile = await this.db.profile.findUniqueOrThrow({ where: { userId }, select: { timezone: true } });
    const today = toLocalIsoDate(now, profile.timezone);
    const date = new Date(`${today}T00:00:00Z`);

    return this.db.$transaction(async (tx) => {
      const prev = await tx.studentWord.findUnique({ where: { userId_wordId: { userId, wordId: word.id } } });
      const next = nextSrs(
        { repetitions: prev?.repetitions ?? 0, intervalDays: prev?.intervalDays ?? 0, easeFactor: prev ? Number(prev.easeFactor) : 2.5, lapses: prev?.lapses ?? 0 },
        dto.grade,
      );
      // "again" brings the card back in 10 minutes; otherwise in whole days.
      const nextReviewAt = next.intervalDays === 0 ? new Date(now.getTime() + 10 * 60_000) : new Date(now.getTime() + next.intervalDays * 86_400_000);
      const firstLearn = !prev?.firstLearnedAt && dto.grade !== 'again';
      const data = {
        status: next.status,
        repetitions: next.repetitions,
        intervalDays: next.intervalDays,
        easeFactor: next.easeFactor,
        lapses: next.lapses,
        lastReviewedAt: now,
        nextReviewAt,
        ...(firstLearn ? { firstLearnedAt: now } : {}),
      };
      await tx.studentWord.upsert({ where: { userId_wordId: { userId, wordId: word.id } }, create: { userId, wordId: word.id, ...data }, update: data });

      let xp = 0;
      if (dto.grade === 'good' || dto.grade === 'easy') {
        const r = await tx.xpEvent.createMany({
          data: [{ userId, reason: 'VOCAB_REVIEW', amount: REVIEW_XP, sourceType: 'word', sourceId: `${word.id}:${today}` }],
          skipDuplicates: true,
        });
        xp = r.count * REVIEW_XP;
      }
      await tx.dailyActivity.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, wordsReviewed: 1, wordsLearned: firstLearn ? 1 : 0, xp },
        update: { wordsReviewed: { increment: 1 }, wordsLearned: { increment: firstLearn ? 1 : 0 }, xp: { increment: xp } },
      });
      return { status: next.status, nextReviewAt: nextReviewAt.toISOString(), intervalDays: next.intervalDays, xp };
    });
  }

  async toggleSave(userId: string, wordId: string) {
    const word = await this.db.vocabularyWord.findFirst({ where: { id: wordId, ...LIVE }, select: { id: true } });
    if (!word) throw new NotFoundException({ message: 'Word not found', code: 'vocab.word' });
    const prev = await this.db.studentWord.findUnique({ where: { userId_wordId: { userId, wordId } }, select: { isSaved: true } });
    const saved = !prev?.isSaved;
    await this.db.studentWord.upsert({ where: { userId_wordId: { userId, wordId } }, create: { userId, wordId, isSaved: saved }, update: { isSaved: saved } });
    return { saved };
  }

  /* ------------------------------ Progress ------------------------------ */

  async progress(userId: string, now = new Date()): Promise<ProgressReport> {
    const profile = await this.db.profile.findUniqueOrThrow({ where: { userId }, select: { timezone: true, currentLevel: true, placementCompletedAt: true } });
    const today = toLocalIsoDate(now, profile.timezone);
    const from = addDays(today, -27);
    const [xp, activity, allDays, skills, lessonsDone, words, mastered, courses, recent] = await Promise.all([
      this.db.xpEvent.aggregate({ where: { userId }, _sum: { amount: true } }),
      this.db.dailyActivity.findMany({ where: { userId, date: { gte: new Date(`${from}T00:00:00Z`) } }, orderBy: { date: 'asc' } }),
      this.db.dailyActivity.aggregate({ where: { userId }, _sum: { minutes: true }, _count: { _all: true } }),
      this.db.skillScore.findMany({ where: { userId }, orderBy: { skill: 'asc' } }),
      this.db.lessonProgress.count({ where: { userId, completedAt: { not: null } } }),
      this.db.studentWord.count({ where: { userId, status: { not: 'NEW' } } }),
      this.db.studentWord.count({ where: { userId, status: 'MASTERED' } }),
      this.db.course.findMany({
        where: { status: 'PUBLISHED', isDemo: false },
        orderBy: [{ level: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
        select: {
          slug: true,
          title: true,
          level: { select: { code: true } },
          units: {
            where: { status: 'PUBLISHED' },
            select: { lessons: { where: { status: 'PUBLISHED' }, select: { progress: { where: { userId }, select: { completedAt: true, score: true } } } } },
          },
        },
      }),
      this.db.lessonProgress.findMany({
        where: { userId, completedAt: { not: null } },
        orderBy: { completedAt: 'desc' },
        take: 8,
        select: { lessonId: true, score: true, completedAt: true, lesson: { select: { title: true, type: true } } },
      }),
    ]);
    const byDate = new Map(activity.map((a) => [a.date.toISOString().slice(0, 10), a]));
    const days = Array.from({ length: 28 }, (_, i) => {
      const date = addDays(from, i);
      const a = byDate.get(date);
      return { date, xp: a?.xp ?? 0, minutes: a?.minutes ?? 0, lessons: a?.lessonsCompleted ?? 0 };
    });
    return {
      totals: { xp: xp._sum.amount ?? 0, minutes: allDays._sum.minutes ?? 0, lessons: lessonsDone, studyDays: allDays._count._all, words, mastered },
      days,
      skills: skills.map((s) => ({ skill: s.skill, score: s.score, samples: s.samples })),
      courses: courses
        .map((c) => {
          const ls = c.units.flatMap((u) => u.lessons);
          const done = ls.filter((l) => l.progress[0]?.completedAt);
          const scores = done.map((l) => l.progress[0]?.score).filter((s) => s != null).map(Number);
          return {
            slug: c.slug,
            title: c.title,
            level: c.level.code as CefrLevel,
            done: done.length,
            total: ls.length,
            avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
          };
        })
        .filter((c) => c.total > 0),
      recent: recent.map((r) => ({ lessonId: r.lessonId, title: r.lesson.title, type: r.lesson.type, score: r.score == null ? null : Number(r.score), completedAt: r.completedAt!.toISOString() })),
      placement: profile.placementCompletedAt && profile.currentLevel ? { level: profile.currentLevel as CefrLevel, date: profile.placementCompletedAt.toISOString() } : null,
    };
  }
}
