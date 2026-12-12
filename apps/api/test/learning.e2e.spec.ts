import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type PathLesson = { id: string; title: string; type: string; locked: boolean; completed: boolean };
type PathUnit = { id: string; number: number; locked: boolean; passed: boolean; lessons: PathLesson[] };
type Q = { id: string; type: string; options?: { id: string }[] };
type Ex = { id: string; questions: Q[] };

/** Learning path, lesson player, grading, XP and the 70% unit-test rule (seeded A1 course). */
describe('Learning path & lessons (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  const http = () => request(app.getHttpServer());
  const auth = () => ({ authorization: `Bearer ${token}` });
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@learning.e2e.test' } } });

  async function a1Units(): Promise<PathUnit[]> {
    const res = await http().get('/api/v1/learning/path').set(auth());
    expect(res.status).toBe(200);
    return res.body.courses.find((c: { slug: string }) => c.slug === 'a1-beginner').units;
  }

  /** Test-only oracle: build answers straight from the DB (the client never gets these). */
  async function answersFor(ex: Ex, mode: 'right' | 'wrong' = 'right') {
    const rows = await prisma.client.question.findMany({ where: { id: { in: ex.questions.map((q) => q.id) } }, include: { options: true } });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ex.questions.map((q) => {
      const r = byId.get(q.id)!;
      const data = r.data as { answers?: string[]; answer?: string; minWords?: number } | null;
      if (mode === 'wrong') return { questionId: q.id, value: r.options.find((o) => !o.isCorrect)?.id ?? 'wrong answer' };
      switch (r.type) {
        case 'MULTIPLE_CHOICE':
        case 'TRUE_FALSE_NOT_GIVEN':
          return { questionId: q.id, value: r.options.find((o) => o.isCorrect)!.id };
        case 'GAP_FILL':
          return { questionId: q.id, value: `  ${data!.answers![0]!.toUpperCase()} ` };
        case 'ORDERING':
          return { questionId: q.id, value: data!.answer! };
        case 'OPEN_WRITING':
          return { questionId: q.id, value: Array.from({ length: data!.minWords! }, (_, i) => `word${i}`).join(' ') };
        default:
          return { questionId: q.id, value: 'done' };
      }
    });
  }

  async function finishLesson(lessonId: string) {
    const lesson = await http().get(`/api/v1/lessons/${lessonId}`).set(auth());
    expect(lesson.status).toBe(200);
    for (const ex of lesson.body.exercises as Ex[]) {
      const r = await http().post(`/api/v1/lessons/${lessonId}/exercises/${ex.id}/attempts`).set(auth()).send({ answers: await answersFor(ex) });
      expect(r.status).toBe(200);
      expect(r.body.correct).toBe(r.body.total);
    }
    const done = await http().post(`/api/v1/lessons/${lessonId}/complete`).set(auth()).send({ timeSpentSec: 300 });
    expect(done.status).toBe(200);
    expect(done.body.completed).toBe(true);
    return done.body;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    const res = await http().post('/api/v1/auth/register').send({ fullName: 'Learner Test', email: `learner-${Date.now()}@learning.e2e.test`, password: 'Passw0rd!' });
    token = res.body.tokens.accessToken;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('requires authentication', async () => {
    expect((await http().get('/api/v1/learning/path')).status).toBe(401);
  });

  it('opens unit 1 lesson 1 only; everything else is locked', async () => {
    const [u1, u2] = await a1Units();
    expect(u1!.locked).toBe(false);
    expect(u1!.lessons.map((l) => l.type)).toEqual(['VOCABULARY', 'GRAMMAR', 'READING', 'LISTENING', 'SPEAKING', 'WRITING', 'WORKBOOK', 'REVIEW']);
    expect(u1!.lessons[0]!.locked).toBe(false);
    expect(u1!.lessons.slice(1).every((l) => l.locked)).toBe(true);
    expect(u2!.locked).toBe(true);

    const locked = await http().get(`/api/v1/lessons/${u1!.lessons[1]!.id}`).set(auth());
    expect(locked.status).toBe(403);
    expect(locked.body.code).toBe('lesson.locked');
  });

  it('serves a lesson without answers, grades attempts and awards XP once', async () => {
    const [u1] = await a1Units();
    const id = u1!.lessons[0]!.id;
    const lesson = await http().get(`/api/v1/lessons/${id}`).set(auth());
    expect(lesson.body.blocks.some((b: { type: string }) => b.type === 'vocab')).toBe(true);
    expect(JSON.stringify(lesson.body.exercises)).not.toMatch(/isCorrect|"answers"|"answer"|explanation/);

    const early = await http().post(`/api/v1/lessons/${id}/complete`).set(auth()).send({ timeSpentSec: 60 });
    expect(early.status).toBe(409);
    expect(early.body.code).toBe('lesson.incomplete');

    const [ex1, ex2] = lesson.body.exercises as Ex[];
    const wrong = await http().post(`/api/v1/lessons/${id}/exercises/${ex1!.id}/attempts`).set(auth()).send({ answers: await answersFor(ex1!, 'wrong') });
    expect(wrong.body.correct).toBe(0);
    expect(wrong.body.items[0].expected).toBeTruthy();

    const mismatch = await http().post(`/api/v1/lessons/${id}/exercises/${ex1!.id}/attempts`).set(auth()).send({ answers: (await answersFor(ex1!)).slice(1) });
    expect(mismatch.status).toBe(409);

    for (const ex of [ex1!, ex2!]) {
      const ok = await http().post(`/api/v1/lessons/${id}/exercises/${ex.id}/attempts`).set(auth()).send({ answers: await answersFor(ex) });
      expect(ok.body.scorePct).toBe(100); // gap answers were sent in upper case with spaces
    }
    const done = await http().post(`/api/v1/lessons/${id}/complete`).set(auth()).send({ timeSpentSec: 600 });
    expect(done.body).toMatchObject({ completed: true, score: 100, xpAwarded: 20, unitPassed: false });
    expect(done.body.nextLessonId).toBe(u1!.lessons[1]!.id);

    const again = await http().post(`/api/v1/lessons/${id}/complete`).set(auth()).send({ timeSpentSec: 60 });
    expect(again.body.xpAwarded).toBe(0);

    const dash = await http().get('/api/v1/dashboard').set(auth());
    expect(dash.body.xp.total).toBe(20);
    expect(dash.body.lessons.completed).toBe(1);
    expect(dash.body.continueLearning.lessonId).toBe(u1!.lessons[1]!.id);
    expect(dash.body.weekly.at(-1)).toMatchObject({ lessons: 1, xp: 20, minutes: 11 });

    const [after] = await a1Units();
    expect(after!.lessons[1]!.locked).toBe(false);
    expect(after!.lessons[2]!.locked).toBe(true);
  });

  it('writing below the word minimum does not count', async () => {
    const [u1] = await a1Units();
    for (const l of u1!.lessons.slice(1, 5)) await finishLesson(l.id);
    const writing = u1!.lessons[5]!;
    const lesson = await http().get(`/api/v1/lessons/${writing.id}`).set(auth());
    const ex = lesson.body.exercises[0] as Ex;
    const short = await http().post(`/api/v1/lessons/${writing.id}/exercises/${ex.id}/attempts`).set(auth()).send({ answers: [{ questionId: ex.questions[0]!.id, value: 'My name is Ali.' }] });
    expect(short.body.correct).toBe(0);
  });

  it('unit test needs 70%: a fail keeps unit 2 locked, a pass opens it', async () => {
    const [u1] = await a1Units();
    for (const l of u1!.lessons.slice(5, 7)) await finishLesson(l.id);
    const testId = u1!.lessons[7]!.id;
    const lesson = await http().get(`/api/v1/lessons/${testId}`).set(auth());
    expect(lesson.body.isUnitTest).toBe(true);
    const ex = lesson.body.exercises[0] as Ex;
    const right = await answersFor(ex);
    const wrong = await answersFor(ex, 'wrong');
    const sixOfTen = right.map((a, i) => (i < 6 ? a : wrong[i]!));
    const r = await http().post(`/api/v1/lessons/${testId}/exercises/${ex.id}/attempts`).set(auth()).send({ answers: sixOfTen });
    expect(r.body.scorePct).toBe(60);
    const fail = await http().post(`/api/v1/lessons/${testId}/complete`).set(auth()).send({ timeSpentSec: 300 });
    expect(fail.body).toMatchObject({ completed: false, passed: false, score: 60, passScore: 70, xpAwarded: 0, unitPassed: false, nextLessonId: null });
    expect((await a1Units())[1]!.locked).toBe(true);

    await http().post(`/api/v1/lessons/${testId}/exercises/${ex.id}/attempts`).set(auth()).send({ answers: right });
    const pass = await http().post(`/api/v1/lessons/${testId}/complete`).set(auth()).send({ timeSpentSec: 300 });
    expect(pass.body).toMatchObject({ completed: true, passed: true, score: 100, xpAwarded: 50, unitPassed: true });
    const [u1b, u2] = await a1Units();
    expect(u1b!.passed).toBe(true);
    expect(u2!.locked).toBe(false);
    expect(u2!.lessons[0]!.locked).toBe(false);
    expect(pass.body.nextLessonId).toBe(u2!.lessons[0]!.id);
  });
});
