/**
 * IELTS GO seed.
 *
 * 1. REFERENCE DATA (always, idempotent, production-safe):
 *    roles, permissions, CEFR levels, plans, achievements.
 * 2. DEMO DATA (only when SEED_DEMO_DATA=true; every row flagged is_demo / "[DEMO]"):
 *    demo accounts, one original A1 demo course, demo vocabulary & grammar,
 *    a REFERENCE_ONLY book record (metadata only — no publisher content is copied).
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import * as argon2 from 'argon2';
import { CEFR_LEVEL_NAMES, CEFR_LEVELS, PLACEMENT_EXAM_SLUG, PLACEMENT_TIME_LIMIT_MIN, ROLE_PERMISSIONS, PERMISSIONS, toLocalIsoDate, addDays, PLAN_PRICES_UZS, type PlanKey } from '@ea/shared';
import { createPrismaClient, type Prisma } from '../src';
import { PLACEMENT_V1 } from './content/placement-v1';
import { A1_COURSE, type SeedCourse, type SeedQuestion } from './content/a1-course';
import { A2_COURSE } from './content/a2-course';
import { SPEAKING_TASKS } from './content/speaking-tasks';
import { WRITING_TASKS } from './content/writing-tasks';
import { LISTENINGS, READINGS } from './content/practice';
import { IELTS_LISTENING_TESTS, type MockQuestion } from './content/ielts-listening';

const COURSES: SeedCourse[] = [A1_COURSE, A2_COURSE];

loadEnv({ path: path.resolve(__dirname, '../../../.env') });

const prisma = createPrismaClient(process.env.DATABASE_URL!);

async function seedReferenceData() {
  // Permissions + roles
  for (const key of Object.values(PERMISSIONS)) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }
  for (const [name, keys] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    const perms = await prisma.permission.findMany({ where: { key: { in: keys } } });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })),
    });
  }

  // CEFR levels
  for (const [i, code] of CEFR_LEVELS.entries()) {
    await prisma.level.upsert({
      where: { code },
      update: { name: CEFR_LEVEL_NAMES[code], sortOrder: i + 1 },
      create: { code, name: CEFR_LEVEL_NAMES[code], sortOrder: i + 1 },
    });
  }

  // Plans (prices are placeholders to be set by admin; AI limits enforce cost control)
  const plans = [
    { key: 'FREE', name: 'Free', priceMonthlyUzs: 0, aiMessagesPerDay: 10, aiVoiceMinPerDay: 0 },
    { key: 'BASIC', name: 'Basic', priceMonthlyUzs: 0, aiMessagesPerDay: 30, aiVoiceMinPerDay: 5 },
    { key: 'PRO', name: 'Pro', priceMonthlyUzs: 0, aiMessagesPerDay: 150, aiVoiceMinPerDay: 30 },
    { key: 'IELTS_PRO', name: 'IELTS Pro', priceMonthlyUzs: 0, aiMessagesPerDay: 200, aiVoiceMinPerDay: 45 },
    { key: 'ACADEMY', name: 'Academy (B2B)', priceMonthlyUzs: 0, aiMessagesPerDay: 200, aiVoiceMinPerDay: 45 },
  ];
  for (const p of plans) {
    // Prices come from @ea/shared (single source for landing, billing and providers).
    const priceMonthlyUzs = PLAN_PRICES_UZS[p.key as PlanKey] ?? 0;
    await prisma.plan.upsert({ where: { key: p.key }, update: { priceMonthlyUzs }, create: { ...p, priceMonthlyUzs, features: {} } });
  }

  // Achievements — all tied to real learning outcomes, not clicks.
  const achievements = [
    { key: 'first_lesson', title: 'First Step', description: 'Complete your first lesson', icon: 'footprints', criteria: { type: 'lessons_completed', count: 1 }, coinReward: 10 },
    { key: 'placement_done', title: 'Know Your Level', description: 'Finish the placement test', icon: 'gauge', criteria: { type: 'placement', count: 1 }, coinReward: 10 },
    { key: 'streak_3', title: 'Warming Up', description: 'Study 3 days in a row', icon: 'flame', criteria: { type: 'streak', days: 3 }, coinReward: 15 },
    { key: 'lessons_10', title: 'Getting Serious', description: 'Complete 10 lessons', icon: 'book-open', criteria: { type: 'lessons_completed', count: 10 }, coinReward: 30 },
    { key: 'unit_passed', title: 'Unit Champion', description: 'Pass a unit test', icon: 'trophy', criteria: { type: 'unit_tests_passed', count: 1 }, coinReward: 30 },
    { key: 'perfect_10', title: 'Sharp Shooter', description: 'Score 100% on 10 different exercises', icon: 'target', criteria: { type: 'perfect_exercises', count: 10 }, coinReward: 30 },
    { key: 'streak_7', title: 'One Week Strong', description: 'Study 7 days in a row', icon: 'flame', criteria: { type: 'streak', days: 7 }, coinReward: 40 },
    { key: 'xp_1000', title: 'Thousand Club', description: 'Earn 1,000 XP', icon: 'zap', criteria: { type: 'xp_total', count: 1000 }, coinReward: 50 },
    { key: 'league_gold', title: 'Golden League', description: 'Reach the Gold league', icon: 'medal', criteria: { type: 'league_tier', tier: 'GOLD' }, coinReward: 50 },
    { key: 'lessons_50', title: 'Marathon Learner', description: 'Complete 50 lessons', icon: 'library', criteria: { type: 'lessons_completed', count: 50 }, coinReward: 100 },
    { key: 'course_completed', title: 'Level Up', description: 'Complete a whole CEFR course', icon: 'graduation-cap', criteria: { type: 'courses_completed', count: 1 }, coinReward: 100 },
    { key: 'words_100', title: 'Word Collector', description: 'Master 100 words (passed spaced reviews)', icon: 'book-marked', criteria: { type: 'words_mastered', count: 100 }, coinReward: 100 },
    { key: 'streak_30', title: 'Habit Builder', description: 'Study 30 days in a row', icon: 'flame', criteria: { type: 'streak', days: 30 }, coinReward: 150 },
  ];
  // Badges reward coins, not XP: XP comes only from real learning.
  for (const [i, a] of achievements.entries()) {
    const data = { ...a, xpReward: 0, sortOrder: i + 1, isActive: true };
    await prisma.achievement.upsert({ where: { key: a.key }, update: data, create: data });
  }
}

async function upsertUser(email: string, fullName: string, roleNames: string[], passwordHash: string) {
  const roles = await prisma.role.findMany({ where: { name: { in: roleNames } } });
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      emailVerifiedAt: new Date(),
      profile: { create: { fullName, locale: 'uz', currentLevel: 'A1', targetLevel: 'B2' } },
      roles: { create: roles.map((r) => ({ roleId: r.id })) },
    },
  });
  // Demo accounts skip onboarding so they land straight on the dashboard.
  await prisma.profile.updateMany({
    where: { userId: user.id, onboardedAt: null },
    data: { onboardedAt: new Date(), learningGoal: 'IELTS', targetIeltsBand: 6.5 },
  });
  return user;
}

async function seedDemoData() {
  const password = process.env.DEMO_PASSWORD || 'Demo12345';
  const hash = await argon2.hash(password, { type: argon2.argon2id });

  const student = await upsertUser('student@demo.ieltsgo.uz', 'Demo Student', ['STUDENT'], hash);
  await upsertUser('teacher@demo.ieltsgo.uz', 'Demo Teacher', ['TEACHER'], hash);
  await upsertUser('admin@demo.ieltsgo.uz', 'Demo Admin', ['ADMIN'], hash);

  const a1 = await prisma.level.findUniqueOrThrow({ where: { code: 'A1' } });
  const a2 = await prisma.level.findUniqueOrThrow({ where: { code: 'A2' } });

  // Book record: metadata only, REFERENCE_ONLY. No pages, answers or audio are stored.
  const book = await prisma.book.upsert({
    where: { slug: 'solutions-3e-elementary-sb' },
    update: {},
    create: {
      slug: 'solutions-3e-elementary-sb',
      title: 'Solutions Elementary (3rd edition) — Student Book',
      series: 'Solutions',
      edition: '3rd',
      publisher: 'Oxford University Press',
      category: 'STUDENT_BOOK',
      levelId: a2.id,
      description: '[DEMO] Reference-only record. Students use their own licensed copy; the platform maps its original lessons to book units.',
      licenseStatus: 'REFERENCE_ONLY',
      status: 'PUBLISHED',
      isDemo: true,
    },
  });

  const course = await prisma.course.upsert({
    where: { slug: 'demo-a1-foundations' },
    update: {},
    create: {
      slug: 'demo-a1-foundations',
      title: '[DEMO] A1 Foundations',
      description: 'Original IELTS GO demo course used to test the platform.',
      levelId: a1.id,
      status: 'PUBLISHED',
      isDemo: true,
    },
  });

  const unit = await prisma.unit.upsert({
    where: { courseId_number: { courseId: course.id, number: 1 } },
    update: {},
    create: {
      courseId: course.id,
      bookId: book.id,
      bookUnitRef: 'Introduction',
      number: 1,
      title: 'Hello! Nice to meet you',
      description: 'Greetings, introductions and the verb "to be".',
      status: 'PUBLISHED',
    },
  });

  const lessons = [
    { slug: 'greetings-vocabulary', title: 'Greetings & introductions', type: 'VOCABULARY', primarySkill: 'VOCABULARY', estimatedMinutes: 15 },
    { slug: 'verb-to-be', title: 'The verb "to be": am, is, are', type: 'GRAMMAR', primarySkill: 'GRAMMAR', estimatedMinutes: 20 },
    { slug: 'meeting-people-listening', title: 'Meeting new people', type: 'LISTENING', primarySkill: 'LISTENING', estimatedMinutes: 15 },
    { slug: 'introduce-yourself', title: 'Introduce yourself', type: 'SPEAKING', primarySkill: 'SPEAKING', estimatedMinutes: 15 },
    { slug: 'my-profile-reading', title: 'Student profiles', type: 'READING', primarySkill: 'READING', estimatedMinutes: 15 },
    { slug: 'write-about-yourself', title: 'Write about yourself', type: 'WRITING', primarySkill: 'WRITING', estimatedMinutes: 20 },
  ] as const;
  const lessonRows = [];
  for (const [i, l] of lessons.entries()) {
    lessonRows.push(
      await prisma.lesson.upsert({
        where: { unitId_slug: { unitId: unit.id, slug: l.slug } },
        update: {},
        create: { ...l, unitId: unit.id, sortOrder: i + 1, status: 'PUBLISHED', publishedAt: new Date() },
      }),
    );
  }

  await prisma.grammarTopic.upsert({
    where: { slug: 'verb-to-be-present' },
    update: {},
    create: {
      slug: 'verb-to-be-present',
      title: 'Present simple of "to be"',
      levelId: a1.id,
      summary: 'am / is / are — affirmative, negative and questions',
      explanationEn: 'Use **am** with I, **is** with he/she/it, **are** with you/we/they.',
      explanationUz: "**am** — I bilan, **is** — he/she/it bilan, **are** — you/we/they bilan ishlatiladi. O'zbek tilida bu fe'l ko'pincha tushib qoladi («Men talabaman»), lekin ingliz tilida u majburiy.",
      explanationRu: 'Используйте **am** с I, **is** с he/she/it, **are** с you/we/they. В русском языке глагол «быть» в настоящем времени опускается, но в английском он обязателен.',
      rules: [{ form: 'I am / He is / They are', note: 'affirmative' }, { form: 'I am not / He is not (isn\'t)', note: 'negative' }, { form: 'Am I...? / Is he...? / Are you...?', note: 'question' }],
      examples: [{ en: 'I am from Uzbekistan.', uz: "Men O'zbekistondanman.", ru: 'Я из Узбекистана.' }],
      commonMistakes: [{ wrong: 'I from Uzbekistan.', right: 'I am from Uzbekistan.', why_uz: "Ingliz tilida 'to be' fe'lini tushirib qoldirib bo'lmaydi.", why_ru: "В английском нельзя опускать глагол 'to be'." }],
      status: 'PUBLISHED',
      isDemo: true,
    },
  });

  const words: Array<[string, 'VERB' | 'NOUN' | 'ADJECTIVE' | 'INTERJECTION' | 'PHRASE', string, string, string, string]> = [
    ['hello', 'INTERJECTION', '/həˈləʊ/', 'salom', 'привет', 'Hello! My name is Ali.'],
    ['name', 'NOUN', '/neɪm/', 'ism', 'имя', 'What is your name?'],
    ['meet', 'VERB', '/miːt/', 'tanishmoq, uchrashmoq', 'встречать, знакомиться', 'Nice to meet you.'],
    ['country', 'NOUN', '/ˈkʌntri/', 'mamlakat', 'страна', 'Uzbekistan is a beautiful country.'],
    ['student', 'NOUN', '/ˈstjuːdnt/', 'talaba, o‘quvchi', 'студент, ученик', 'I am a student.'],
    ['friend', 'NOUN', '/frend/', "do'st", 'друг', 'She is my best friend.'],
    ['improve', 'VERB', '/ɪmˈpruːv/', 'yaxshilamoq', 'улучшать', 'I want to improve my English.'],
    ['learn', 'VERB', '/lɜːn/', "o'rganmoq", 'учить, изучать', 'We learn English every day.'],
    ['teacher', 'NOUN', '/ˈtiːtʃə(r)/', "o'qituvchi", 'учитель', 'My teacher is very kind.'],
    ['happy', 'ADJECTIVE', '/ˈhæpi/', 'baxtli, xursand', 'счастливый', 'I am happy today.'],
    ['family', 'NOUN', '/ˈfæməli/', 'oila', 'семья', 'My family is big.'],
    ['nice to meet you', 'PHRASE', '/naɪs tə miːt juː/', 'tanishganimdan xursandman', 'приятно познакомиться', 'Hi, I am Sara. Nice to meet you!'],
  ];
  for (const [i, [lemma, pos, ipa, uz, ru, example]] of words.entries()) {
    const w = await prisma.vocabularyWord.upsert({
      where: { lemma_partOfSpeech: { lemma, partOfSpeech: pos } },
      update: {},
      create: {
        lemma,
        partOfSpeech: pos,
        levelId: a1.id,
        status: 'PUBLISHED',
        isDemo: true,
        translations: { create: [{ locale: 'uz', translation: uz }, { locale: 'ru', translation: ru }] },
        pronunciations: { create: [{ accent: 'UK', ipa }] },
        examples: { create: [{ sentence: example }] },
      },
    });
    await prisma.lessonWord.upsert({
      where: { lessonId_wordId: { lessonId: lessonRows[0]!.id, wordId: w.id } },
      update: {},
      create: { lessonId: lessonRows[0]!.id, wordId: w.id, sortOrder: i + 1 },
    });
  }

  // Demo student: enrolled, first lesson done, second in progress, 5 days of history.
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student.id, courseId: course.id } },
    update: {},
    create: { userId: student.id, courseId: course.id },
  });
  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId: student.id, lessonId: lessonRows[0]!.id } },
    update: {},
    create: { userId: student.id, lessonId: lessonRows[0]!.id, progressPercent: 100, score: 90, timeSpentSec: 900, completedAt: new Date() },
  });
  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId: student.id, lessonId: lessonRows[1]!.id } },
    update: {},
    create: { userId: student.id, lessonId: lessonRows[1]!.id, progressPercent: 40, timeSpentSec: 480 },
  });

  const today = toLocalIsoDate(new Date(), 'Asia/Tashkent');
  const history = [
    [-5, 22, 1, 40], [-4, 18, 0, 25], [-3, 30, 1, 55], [-2, 12, 0, 15], [-1, 25, 1, 45],
  ] as const;
  for (const [offset, minutes, lessonsCompleted, xp] of history) {
    const date = new Date(`${addDays(today, offset)}T00:00:00Z`);
    await prisma.dailyActivity.upsert({
      where: { userId_date: { userId: student.id, date } },
      update: {},
      create: { userId: student.id, date, minutes, lessonsCompleted, xp, wordsLearned: 6, goalMet: minutes >= 20 },
    });
    await prisma.xpEvent.upsert({
      where: { userId_reason_sourceType_sourceId: { userId: student.id, reason: 'DAILY_GOAL', sourceType: 'demo_seed', sourceId: String(offset) } },
      update: {},
      create: { userId: student.id, reason: 'DAILY_GOAL', amount: xp, sourceType: 'demo_seed', sourceId: String(offset) },
    });
  }
  const skillDemo = { GRAMMAR: 46, VOCABULARY: 58, READING: 40, LISTENING: 35, SPEAKING: 22, WRITING: 28 } as const;
  for (const [skill, score] of Object.entries(skillDemo)) {
    await prisma.skillScore.upsert({
      where: { userId_skill: { userId: student.id, skill: skill as keyof typeof skillDemo } },
      update: {},
      create: { userId: student.id, skill: skill as keyof typeof skillDemo, score, samples: 3 },
    });
  }
}

/**
 * Placement test (production content, original items). Idempotent: items are
 * matched by their stable tag key and never rewritten once created.
 */
async function seedPlacement() {
  const exam = await prisma.exam.upsert({
    where: { slug: PLACEMENT_EXAM_SLUG },
    update: { timeLimitMin: PLACEMENT_TIME_LIMIT_MIN, status: 'PUBLISHED' },
    create: {
      slug: PLACEMENT_EXAM_SLUG,
      title: 'IELTS GO placement test v1',
      family: 'PLACEMENT',
      type: 'PLACEMENT',
      timeLimitMin: PLACEMENT_TIME_LIMIT_MIN,
      randomize: true,
      status: 'PUBLISHED',
      instructions: 'Staged A1→C1 test. Result is an estimate, not an official certificate.',
    },
  });
  let created = 0;
  for (const item of PLACEMENT_V1) {
    const tag = `${PLACEMENT_EXAM_SLUG}:${item.key}`;
    const exists = await prisma.question.findFirst({ where: { tags: { has: tag } }, select: { id: true } });
    if (exists) continue;
    await prisma.question.create({
      data: {
        type: 'MULTIPLE_CHOICE',
        prompt: item.prompt,
        data: item.passage ? { passage: item.passage } : undefined,
        explanation: item.explanation,
        skill: item.skill,
        level: item.level,
        difficulty: CEFR_LEVELS.indexOf(item.level) + 1,
        tags: ['placement', PLACEMENT_EXAM_SLUG, tag],
        status: 'PUBLISHED',
        options: {
          create: item.options.map((text, i) => ({
            label: String.fromCharCode(65 + i),
            text,
            isCorrect: i === item.answer,
            sortOrder: i,
          })),
        },
      },
    });
    created++;
  }
  return { examId: exam.id, created };
}

function questionData(q: SeedQuestion) {
  switch (q.type) {
    case 'GAP_FILL':
      return { answers: q.answers };
    case 'ORDERING':
      return { answer: q.answer };
    case 'OPEN_WRITING':
      return { minWords: q.minWords };
    default:
      return undefined;
  }
}

function questionOptions(q: SeedQuestion) {
  if (q.type === 'MULTIPLE_CHOICE') {
    return q.options.map((text, i) => ({ label: String.fromCharCode(65 + i), text, isCorrect: i === q.answer, sortOrder: i }));
  }
  if (q.type === 'TRUE_FALSE_NOT_GIVEN') {
    return (['True', 'False', 'Not given'] as const).map((text, i) => ({ label: String.fromCharCode(65 + i), text, isCorrect: text === q.answer, sortOrder: i }));
  }
  return [];
}

/**
 * Curriculum (production content, original). Idempotent: course/unit are
 * upserted, a lesson is created only if its slug does not exist in the unit
 * yet — published lessons are never rewritten, so learners' answers stay valid.
 */
async function seedCourse(c: SeedCourse) {
  const level = await prisma.level.findUniqueOrThrow({ where: { code: c.level } });
  const course = await prisma.course.upsert({
    where: { slug: c.slug },
    update: { title: c.title, description: c.description, status: 'PUBLISHED' },
    create: { slug: c.slug, title: c.title, description: c.description, levelId: level.id, status: 'PUBLISHED', sortOrder: 1 },
  });
  let created = 0;
  for (const u of c.units) {
    const unit = await prisma.unit.upsert({
      where: { courseId_number: { courseId: course.id, number: u.number } },
      update: { title: u.title, description: u.description, status: 'PUBLISHED' },
      create: { courseId: course.id, number: u.number, title: u.title, description: u.description, passScore: 70, status: 'PUBLISHED' },
    });
    for (const [li, l] of u.lessons.entries()) {
      const exists = await prisma.lesson.findUnique({ where: { unitId_slug: { unitId: unit.id, slug: l.slug } }, select: { id: true } });
      if (exists) continue;
      await prisma.$transaction(async (tx) => {
        const lesson = await tx.lesson.create({
          data: {
            unitId: unit.id, slug: l.slug, title: l.title, type: l.type, primarySkill: l.skill, objective: l.objective,
            estimatedMinutes: l.minutes, xpReward: l.xp, sortOrder: li + 1, status: 'PUBLISHED', publishedAt: new Date(),
          },
        });
        await tx.lessonContent.createMany({
          data: l.blocks.map(({ type, ...body }, bi) => ({ lessonId: lesson.id, blockType: type, body, sortOrder: bi + 1 })),
        });
        for (const [ei, e] of l.exercises.entries()) {
          const exercise = await tx.exercise.create({
            data: { lessonId: lesson.id, title: e.title, instructions: e.instructions, skill: l.skill, isWorkbook: l.type === 'WORKBOOK', sortOrder: ei + 1, status: 'PUBLISHED' },
          });
          for (const [qi, q] of e.questions.entries()) {
            const explain = 'explain' in q ? q.explain : undefined;
            const question = await tx.question.create({
              data: {
                type: q.type, prompt: q.prompt, data: questionData(q), skill: l.skill, level: c.level,
                explanation: explain?.en, explanationUz: explain?.uz, explanationRu: explain?.ru,
                tags: [c.slug, `${c.slug}:${l.slug}`], status: 'PUBLISHED',
                options: { create: questionOptions(q) },
              },
            });
            await tx.exerciseQuestion.create({ data: { exerciseId: exercise.id, questionId: question.id, sortOrder: qi + 1 } });
          }
        }
      }, { timeout: 30_000 });
      created++;
    }
  }
  return created;
}

/** Builds the vocabulary list and Grammar Academy from the course's vocab and grammar blocks (idempotent). */
async function seedStudyIndex(c: SeedCourse) {
  const level = await prisma.level.findUniqueOrThrow({ where: { code: c.level } });
  const course = await prisma.course.findUniqueOrThrow({ where: { slug: c.slug } });
  const levelIdx = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(c.level);
  let words = 0;
  let topics = 0;
  for (const u of c.units) {
    const unit = await prisma.unit.findUniqueOrThrow({ where: { courseId_number: { courseId: course.id, number: u.number } } });
    for (const [li, l] of u.lessons.entries()) {
      const lesson = await prisma.lesson.findUnique({ where: { unitId_slug: { unitId: unit.id, slug: l.slug } }, select: { id: true } });
      if (!lesson) continue;
      let order = 0;
      for (const b of l.blocks) {
        if (b.type === 'vocab') {
          for (const w of b.words) {
            const pos = w.pos ?? 'NOUN';
            const word = await prisma.vocabularyWord.upsert({
              where: { lemma_partOfSpeech: { lemma: w.en, partOfSpeech: pos } },
              update: { status: 'PUBLISHED', isDemo: false },
              create: { lemma: w.en, partOfSpeech: pos, levelId: level.id, frequencyRank: levelIdx * 10000 + u.number * 100 + order, status: 'PUBLISHED' },
              include: { _count: { select: { translations: true, examples: true } } },
            });
            if (!word._count.translations)
              await prisma.wordTranslation.createMany({ data: [{ wordId: word.id, locale: 'uz', translation: w.uz }, { wordId: word.id, locale: 'ru', translation: w.ru }] });
            if (!word._count.examples) await prisma.wordExample.create({ data: { wordId: word.id, sentence: w.example } });
            if (w.ipa)
              await prisma.pronunciation.upsert({ where: { wordId_accent: { wordId: word.id, accent: 'UK' } }, update: {}, create: { wordId: word.id, accent: 'UK', ipa: w.ipa } });
            await prisma.lessonWord.upsert({
              where: { lessonId_wordId: { lessonId: lesson.id, wordId: word.id } },
              update: {},
              create: { lessonId: lesson.id, wordId: word.id, sortOrder: ++order },
            });
            words++;
          }
        }
        if (b.type === 'grammar') {
          const slug = `${c.slug}-${l.slug}`;
          const data = {
            title: b.title, levelId: level.id, summary: l.objective,
            explanationEn: b.explanation.en, explanationUz: b.explanation.uz, explanationRu: b.explanation.ru,
            rules: b.rules, commonMistakes: b.mistakes ?? [], sortOrder: levelIdx * 1000 + u.number * 10 + li, status: 'PUBLISHED' as const, isDemo: false,
          };
          const topic = await prisma.grammarTopic.upsert({ where: { slug }, update: data, create: { slug, ...data } });
          await prisma.lessonGrammar.upsert({
            where: { lessonId_grammarTopicId: { lessonId: lesson.id, grammarTopicId: topic.id } },
            update: {},
            create: { lessonId: lesson.id, grammarTopicId: topic.id },
          });
          topics++;
        }
      }
    }
  }
  return { words, topics };
}

/** Test centre: level tests that draw fresh questions from the original course bank on every attempt. */
const PRACTICE_EXAMS = [
  { slug: 'level-test-a1', title: 'A1 level test', level: 'A1', minutes: 20, instructions: '20 questions from the A1 course: grammar and vocabulary. New questions on every attempt.',
    sections: [{ title: 'Grammar', skill: 'GRAMMAR', count: 12, levels: ['A1'] }, { title: 'Vocabulary', skill: 'VOCABULARY', count: 8, levels: ['A1'] }] },
  { slug: 'level-test-a2', title: 'A2 level test', level: 'A2', minutes: 20, instructions: '20 questions from the A2 course: grammar and vocabulary. New questions on every attempt.',
    sections: [{ title: 'Grammar', skill: 'GRAMMAR', count: 12, levels: ['A2'] }, { title: 'Vocabulary', skill: 'VOCABULARY', count: 8, levels: ['A2'] }] },
  { slug: 'grammar-sprint', title: 'Grammar sprint', level: null, minutes: 5, instructions: '10 quick grammar questions from A1 and A2. Beat the clock!',
    sections: [{ title: 'Grammar', skill: 'GRAMMAR', count: 10, levels: ['A1', 'A2'] }] },
] as const;

/** Original speaking prompts for the Speaking studio (matched by title, so edits update in place). */
async function seedSpeaking() {
  for (const t of SPEAKING_TASKS) {
    const data = { prompt: t.prompt, level: t.level, ieltsPart: t.ieltsPart, cueCard: t.cueCard ?? undefined, prepSeconds: t.prepSeconds, speakSeconds: t.speakSeconds, status: 'PUBLISHED' as const };
    const prev = await prisma.speakingTask.findFirst({ where: { title: t.title, lessonId: null } });
    if (prev) await prisma.speakingTask.update({ where: { id: prev.id }, data });
    else await prisma.speakingTask.create({ data: { title: t.title, ...data } });
  }
  return SPEAKING_TASKS.length;
}

async function seedWriting() {
  for (const t of WRITING_TASKS) {
    const rubric = { tips: t.tips, ...(t.chart ? { chart: t.chart } : {}) } as unknown as Prisma.InputJsonValue;
    const data = { prompt: t.prompt, kind: t.kind, level: t.level, minWords: t.minWords, timeLimitMin: t.timeLimitMin, rubric, status: 'PUBLISHED' as const };
    const prev = await prisma.writingTask.findFirst({ where: { title: t.title, lessonId: null } });
    if (prev) await prisma.writingTask.update({ where: { id: prev.id }, data });
    else await prisma.writingTask.create({ data: { title: t.title, ...data } });
  }
  return WRITING_TASKS.length;
}

/** Reading passages and listening scripts with their question sets. Creates new ones; updates texts of existing ones. */
async function seedPractice() {
  let created = 0;
  const addQuestions = async (tx: Prisma.TransactionClient, exerciseId: string, qs: SeedQuestion[], skill: 'READING' | 'LISTENING', level: string, tag: string) => {
    for (const [qi, q] of qs.entries()) {
      const question = await tx.question.create({
        data: { type: q.type, prompt: q.prompt, data: questionData(q), skill, level: level as never, tags: [tag], status: 'PUBLISHED', options: { create: questionOptions(q) } },
      });
      await tx.exerciseQuestion.create({ data: { exerciseId, questionId: question.id, sortOrder: qi + 1 } });
    }
  };
  for (const r of READINGS) {
    const source = `ieltsgo:reading:${r.slug}`;
    const wordCount = r.body.split(/\s+/).filter(Boolean).length;
    const prev = await prisma.readingPassage.findFirst({ where: { source } });
    if (prev) {
      await prisma.readingPassage.update({ where: { id: prev.id }, data: { title: r.title, body: r.body, level: r.level, isIelts: r.ielts, wordCount } });
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const p = await tx.readingPassage.create({ data: { title: r.title, body: r.body, level: r.level, isIelts: r.ielts, wordCount, source, status: 'PUBLISHED' } });
      const ex = await tx.exercise.create({ data: { readingId: p.id, title: r.title, instructions: `${r.minutes}`, skill: 'READING', status: 'PUBLISHED' } });
      await addQuestions(tx, ex.id, r.questions, 'READING', r.level, source);
    }, { timeout: 30_000 });
    created++;
  }
  for (const l of LISTENINGS) {
    const storageKey = `tts:listening:${l.slug}`;
    const audio = await prisma.audioAsset.upsert({
      where: { storageKey },
      update: { transcript: l.script },
      create: { storageKey, mimeType: 'text/x-tts-script', transcript: l.script, transcriptAllowed: true, licenseStatus: 'ORIGINAL', source: 'TTS' },
    });
    const prev = await prisma.listeningTask.findFirst({ where: { audioId: audio.id } });
    if (prev) {
      await prisma.listeningTask.update({ where: { id: prev.id }, data: { title: l.title, level: l.level, isIelts: l.ielts, maxPlays: l.maxPlays } });
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const t = await tx.listeningTask.create({ data: { audioId: audio.id, title: l.title, level: l.level, isIelts: l.ielts, maxPlays: l.maxPlays, status: 'PUBLISHED' } });
      const ex = await tx.exercise.create({ data: { listeningId: t.id, title: l.title, skill: 'LISTENING', status: 'PUBLISHED' } });
      await addQuestions(tx, ex.id, l.questions, 'LISTENING', l.level, storageKey);
    }, { timeout: 30_000 });
    created++;
  }
  return { readings: READINGS.length, listenings: LISTENINGS.length, created };
}

/** Question rows for one mock question: gap → GAP_FILL; multiple choice and matching → MULTIPLE_CHOICE with lettered options. */
function mockQuestionRow(q: MockQuestion, maxWords: number | undefined, letters: string[] | undefined) {
  if ('gap' in q) return { type: 'GAP_FILL' as const, prompt: q.gap, data: { n: q.n, answers: q.answers, maxWords: maxWords ?? 1 }, options: [] };
  if ('mc' in q) {
    return { type: 'MULTIPLE_CHOICE' as const, prompt: q.mc, data: { n: q.n }, options: q.options.map((text, i) => ({ label: 'ABC'[i]!, text, isCorrect: 'ABC'[i] === q.answer, sortOrder: i + 1 })) };
  }
  return { type: 'MULTIPLE_CHOICE' as const, prompt: q.match, data: { n: q.n, match: true }, options: (letters ?? []).map((l, i) => ({ label: l, text: l, isCorrect: l === q.answer, sortOrder: i + 1 })) };
}

/** Full IELTS-format listening tests (4 parts, 40 questions). Re-running updates texts and answers in place. */
async function seedIeltsMocks() {
  for (const test of IELTS_LISTENING_TESTS) {
    const data = {
      title: test.title, family: 'IELTS' as const, type: 'IELTS_ACADEMIC' as const, timeLimitMin: 45, randomize: false, status: 'PUBLISHED' as const, isDemo: false,
      instructions: 'listening',
    };
    const exam = await prisma.exam.upsert({ where: { slug: test.slug }, update: data, create: { slug: test.slug, ...data } });
    for (const [pi, part] of test.parts.entries()) {
      const storageKey = `tts:ielts:${test.slug}:part${pi + 1}`;
      const audio = await prisma.audioAsset.upsert({
        where: { storageKey },
        update: { transcript: part.script },
        create: { storageKey, mimeType: 'text/x-tts-script', transcript: part.script, transcriptAllowed: true, licenseStatus: 'ORIGINAL', source: 'TTS' },
      });
      const listening =
        (await prisma.listeningTask.findFirst({ where: { audioId: audio.id } })) ??
        (await prisma.listeningTask.create({ data: { audioId: audio.id, title: part.title, level: 'B2', isIelts: true, maxPlays: 1, status: 'PUBLISHED' } }));
      await prisma.listeningTask.update({ where: { id: listening.id }, data: { title: part.title } });
      const meta = { title: part.title, preview: part.preview, groups: part.groups } as unknown as Prisma.InputJsonValue;
      const section =
        (await prisma.examSection.findFirst({ where: { examId: exam.id, sortOrder: pi + 1 } })) ??
        (await prisma.examSection.create({ data: { examId: exam.id, title: `Part ${pi + 1}`, skill: 'LISTENING', sortOrder: pi + 1, listeningId: listening.id } }));
      await prisma.examSection.update({ where: { id: section.id }, data: { title: `Part ${pi + 1}`, listeningId: listening.id, meta } });
      const links = await prisma.examSectionQuestion.findMany({ where: { sectionId: section.id }, orderBy: { sortOrder: 'asc' } });
      for (const [qi, q] of part.questions.entries()) {
        const group = part.groups.find((g) => q.n >= g.from && q.n <= g.to);
        const row = mockQuestionRow(q, group?.maxWords, group?.letters?.map((l) => l.letter));
        const base = { type: row.type, prompt: row.prompt, data: row.data, skill: 'LISTENING' as const, level: 'B2' as const, tags: ['ielts-mock', test.slug], status: 'PUBLISHED' as const, audioId: audio.id };
        const link = links[qi];
        await prisma.$transaction(async (tx) => {
          if (link) {
            await tx.question.update({ where: { id: link.questionId }, data: base });
            // Options are updated in place so saved answers (which store option ids) stay valid.
            const old = await tx.questionOption.findMany({ where: { questionId: link.questionId }, orderBy: { sortOrder: 'asc' } });
            for (const [oi, o] of row.options.entries()) {
              if (old[oi]) await tx.questionOption.update({ where: { id: old[oi].id }, data: o });
              else await tx.questionOption.create({ data: { ...o, questionId: link.questionId } });
            }
            if (old.length > row.options.length) await tx.questionOption.deleteMany({ where: { id: { in: old.slice(row.options.length).map((o) => o.id) } } });
          } else {
            const created = await tx.question.create({ data: { ...base, options: { create: row.options } } });
            await tx.examSectionQuestion.create({ data: { sectionId: section.id, questionId: created.id, sortOrder: qi + 1 } });
          }
        });
      }
    }
  }
  return IELTS_LISTENING_TESTS.length;
}

async function seedExams() {
  for (const e of PRACTICE_EXAMS) {
    const level = e.level ? await prisma.level.findUniqueOrThrow({ where: { code: e.level } }) : null;
    const data = {
      title: e.title, family: 'INTERNAL' as const, type: 'PROGRESS_TEST' as const, levelId: level?.id ?? null, timeLimitMin: e.minutes,
      passScorePct: 70, randomize: true, instructions: e.instructions, status: 'PUBLISHED' as const, isDemo: false,
    };
    const exam = await prisma.exam.upsert({ where: { slug: e.slug }, update: data, create: { slug: e.slug, ...data } });
    await prisma.examSection.deleteMany({ where: { examId: exam.id } });
    await prisma.examSection.createMany({
      data: e.sections.map((sec, i) => ({
        examId: exam.id, title: sec.title, skill: sec.skill, sortOrder: i + 1, drawCount: sec.count,
        drawFilter: { levels: [...sec.levels], skills: [sec.skill], types: ['MULTIPLE_CHOICE', 'GAP_FILL'] },
      })),
    });
  }
  return PRACTICE_EXAMS.length;
}

async function main() {
  await seedReferenceData();
  for (const course of COURSES) {
    const lessons = await seedCourse(course);
    const index = await seedStudyIndex(course);
    console.log(`✔ Curriculum ready: ${course.title} (${lessons} new lessons, ${index.words} words, ${index.topics} grammar topics)`);
  }
  console.log(`✔ Test centre ready (${await seedExams()} tests)`);
  console.log(`✔ Speaking studio ready (${await seedSpeaking()} tasks)`);
  console.log(`✔ Writing studio ready (${await seedWriting()} tasks)`);
  const practice = await seedPractice();
  console.log(`✔ Reading & listening ready (${practice.readings} passages, ${practice.listenings} recordings, ${practice.created} new)`);
  console.log(`✔ IELTS listening tests ready (${await seedIeltsMocks()} full tests)`);
  const placement = await seedPlacement();
  console.log(`✔ Placement test ready (${placement.created} new items)`);
  console.log('✔ Reference data seeded (roles, permissions, levels, plans, achievements)');
  if (process.env.SEED_DEMO_DATA === 'true') {
    if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed demo data in production');
    await seedDemoData();
    console.log('✔ Demo data seeded — accounts: student@ / teacher@ / admin@demo.ieltsgo.uz');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
