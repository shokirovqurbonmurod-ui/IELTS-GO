import { Injectable, NotFoundException } from '@nestjs/common';
import {
  PERMISSIONS,
  type BookAnswer,
  type BookExercise,
  type BookQuestion,
  type BookShelf,
  type CefrLevel,
  type CourseBookSection,
  type CourseBookSummary,
  type CourseBookUnit,
  type CourseBookView,
  type LessonBlock,
  type PathCourse,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RequestUser } from '../common/decorators.js';
import { LearningService } from './learning.service.js';
import { gradeQuestion, toClientQuestion, type GradableQuestion } from './grading.js';

type Word = { en: string; uz: string; ru: string; pos?: string; example: string };
const ANSWER_SHELVES: BookShelf[] = ['student-book-answers', 'workbook-answers'];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * IELTS GO's own books, generated from the published course: Student's Book (lessons),
 * Workbook (extra practice), and both answer keys. Paid units stay locked for Free learners,
 * and an answer key opens only after the learner passes that unit (teachers see all).
 */
@Injectable()
export class CourseBooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly learning: LearningService,
  ) {}
  private get db() {
    return this.prisma.client;
  }

  private load(slug?: string) {
    return this.db.course.findMany({
      where: { status: 'PUBLISHED', isDemo: false, ...(slug ? { slug } : {}) },
      orderBy: [{ level: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        level: { select: { code: true } },
        units: {
          where: { status: 'PUBLISHED' },
          orderBy: { number: 'asc' },
          include: {
            lessons: {
              where: { status: 'PUBLISHED' },
              orderBy: { sortOrder: 'asc' },
              include: {
                contents: { orderBy: { sortOrder: 'asc' } },
                exercises: {
                  where: { status: 'PUBLISHED' },
                  orderBy: { sortOrder: 'asc' },
                  include: { questions: { orderBy: { sortOrder: 'asc' }, include: { question: { include: { options: { orderBy: { sortOrder: 'asc' } } } } } } },
                },
              },
            },
          },
        },
      },
    });
  }

  private lockFor(shelf: BookShelf, unit: { requiresPlan: boolean; passed: boolean } | undefined, teacher: boolean): CourseBookUnit['locked'] {
    if (!unit || unit.requiresPlan) return 'plan';
    if (ANSWER_SHELVES.includes(shelf) && !unit.passed && !teacher) return 'progress';
    return null;
  }

  private isTeacher(user: RequestUser) {
    return user.permissions.includes(PERMISSIONS.CLASS_MANAGE) || user.permissions.includes(PERMISSIONS.CONTENT_EDIT);
  }

  async list(user: RequestUser, shelf: BookShelf): Promise<CourseBookSummary[]> {
    const [courses, path] = await Promise.all([this.load(), this.learning.getPath(user.id)]);
    const teacher = this.isTeacher(user);
    return courses.map((c) => {
      const pc = path.courses.find((p) => p.slug === c.slug);
      const lessons = c.units.flatMap((u) => u.lessons);
      const words = new Set(lessons.flatMap((l) => l.contents.filter((b) => b.blockType === 'vocab').flatMap((b) => (b.body as { words: Word[] }).words.map((w) => w.en))));
      return {
        course: c.slug,
        title: c.title,
        level: c.level.code as CefrLevel,
        shelf,
        units: c.units.length,
        lessons: lessons.length,
        words: words.size,
        openUnits: c.units.filter((u) => !this.lockFor(shelf, pc?.units.find((x) => x.id === u.id), teacher)).length,
      };
    });
  }

  async get(user: RequestUser, slug: string, shelf: BookShelf): Promise<CourseBookView> {
    const [[c], path] = await Promise.all([this.load(slug), this.learning.getPath(user.id)]);
    if (!c) throw new NotFoundException({ message: 'Book not found', code: 'book.notFound' });
    const pc: PathCourse | undefined = path.courses.find((p) => p.slug === slug);
    const teacher = this.isTeacher(user);

    const units: CourseBookUnit[] = c.units.map((u) => {
      const locked = this.lockFor(shelf, pc?.units.find((x) => x.id === u.id), teacher);
      const base = { number: u.number, title: u.title, description: u.description, locked };
      if (locked) return { ...base, sections: [] };
      const lessons = u.lessons.filter((l) => l.type !== 'REVIEW');
      const review = u.lessons.filter((l) => l.type === 'REVIEW');
      const words: Word[] = [];
      for (const l of u.lessons) for (const b of l.contents) if (b.blockType === 'vocab') for (const w of (b.body as { words: Word[] }).words) if (!words.some((x) => x.en === w.en)) words.push(w);
      const exQuestions = (e: (typeof lessons)[number]['exercises'][number]) => e.questions.map(({ question }) => question as GradableQuestion & typeof question);
      const asExercise = (e: (typeof lessons)[number]['exercises'][number]): BookExercise => ({
        title: e.title,
        instructions: e.instructions,
        questions: exQuestions(e).map((q, i): BookQuestion => {
          const cq = toClientQuestion(q);
          return { n: i + 1, type: cq.type, prompt: cq.prompt, options: cq.options?.map((o) => o.text), tokens: cq.tokens, minWords: cq.minWords };
        }),
      });
      const asAnswers = (e: (typeof lessons)[number]['exercises'][number]): BookAnswer[] =>
        exQuestions(e).map((q, i) => ({ n: i + 1, answer: gradeQuestion(q, null).expected ?? null }));

      // Workbook: "complete the sentence" from each word's example.
      const gaps = words
        .map((w) => ({ w, re: new RegExp(`\\b${esc(w.en)}\\b`, 'i') }))
        .filter(({ w, re }) => w.example && re.test(w.example))
        .map(({ w, re }, i) => ({ n: i + 1, prompt: w.example.replace(re, '________'), answer: w.example.match(re)![0] }));
      const translate = words.map((w, i) => ({ n: i + 1, uz: w.uz, ru: w.ru, pos: w.pos }));

      let sections: CourseBookSection[] = [];
      switch (shelf) {
        case 'student-books':
          sections = lessons.map((l) => ({
            type: 'lesson',
            title: l.title,
            skill: l.primarySkill,
            objective: l.objective,
            blocks: l.contents.map((b) => ({ ...(b.body as object), type: b.blockType }) as LessonBlock),
            exercises: l.exercises.map(asExercise),
          }));
          break;
        case 'student-book-answers':
          sections = [{ type: 'answers', title: u.title, groups: lessons.flatMap((l) => l.exercises.map((e) => ({ title: `${l.title} · ${e.title}`, answers: asAnswers(e) }))) }];
          break;
        case 'workbooks':
          sections = [
            ...(translate.length ? [{ type: 'translate' as const, title: 'Vocabulary: write the English word', words: translate }] : []),
            ...(gaps.length
              ? [{ type: 'exercise' as const, exercise: { title: 'Vocabulary in context', instructions: 'Complete each sentence with a word from this unit.', questions: gaps.map((g) => ({ n: g.n, type: 'GAP_FILL', prompt: g.prompt })) } }]
              : []),
            ...review.flatMap((l) => l.exercises.map((e) => ({ type: 'exercise' as const, exercise: asExercise(e) }))),
          ];
          break;
        case 'workbook-answers':
          sections = [
            {
              type: 'answers',
              title: u.title,
              groups: [
                ...(words.length ? [{ title: 'Vocabulary: write the English word', answers: words.map((w, i) => ({ n: i + 1, answer: w.en })) }] : []),
                ...(gaps.length ? [{ title: 'Vocabulary in context', answers: gaps.map((g) => ({ n: g.n, answer: g.answer })) }] : []),
                ...review.flatMap((l) => l.exercises.map((e) => ({ title: e.title, answers: asAnswers(e) }))),
              ],
            },
          ];
          break;
      }
      return { ...base, sections };
    });

    return { course: c.slug, title: c.title, level: c.level.code as CefrLevel, shelf, description: c.description, units };
  }
}
