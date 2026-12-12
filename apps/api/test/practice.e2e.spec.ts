import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Reading & listening practice: lists, no answers leaked, server-side grading, XP once a day. */
describe('Reading & listening practice (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  let userId = '';
  const http = () => request(app.getHttpServer());
  const auth = () => ({ authorization: `Bearer ${token}` });
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@practice.e2e.test' } } });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    const r = await http().post('/api/v1/auth/register').send({ fullName: 'Practice Learner', email: `p-${Date.now()}@practice.e2e.test`, password: 'Passw0rd!' });
    token = r.body.tokens.accessToken;
    userId = r.body.user.id;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('lists reading and listening with filters', async () => {
    expect((await http().get('/api/v1/practice/reading')).status).toBe(401);
    const rd = await http().get('/api/v1/practice/reading').set(auth());
    expect(rd.body.length).toBeGreaterThanOrEqual(8);
    expect(rd.body[0]).toMatchObject({ kind: 'reading', level: 'A1', attempts: 0, best: null });
    expect(rd.body[0].questions).toBeGreaterThan(4);
    const ls = await http().get('/api/v1/practice/listening?ielts=1').set(auth());
    expect(ls.body).toHaveLength(2);
    expect(ls.body.every((x: { maxPlays: number }) => x.maxPlays === 1)).toBe(true);
    expect((await http().get('/api/v1/practice/reading?level=B1').set(auth())).body).toHaveLength(2);
    expect((await http().get('/api/v1/practice/podcast').set(auth())).body.code).toBe('practice.kind');
    expect((await http().get('/api/v1/practice/reading?level=Z9').set(auth())).status).toBe(400);
  });

  it('a reading view has the passage and questions without answers; grading is on the server', async () => {
    const list = await http().get('/api/v1/practice/reading?level=A1').set(auth());
    const id = list.body.find((x: { title: string }) => x.title === 'A new neighbour').id;
    const v = await http().get(`/api/v1/practice/reading/${id}`).set(auth());
    expect(v.body.body).toContain('Mrs Karimova');
    expect(v.body.script).toBeNull();
    const raw = JSON.stringify(v.body.questionList);
    expect(raw).not.toContain('isCorrect');
    expect(raw).not.toContain('answers');
    // Answer everything right using the database (as a perfect learner would).
    const qs = await prisma.client.exerciseQuestion.findMany({ where: { exerciseId: v.body.exerciseId }, include: { question: { include: { options: true } } } });
    const answers = qs.map((eq) => {
      const q = eq.question;
      if (q.type === 'GAP_FILL') return { questionId: q.id, value: ` ${((q.data as { answers: string[] }).answers[0] ?? '').toUpperCase()} ` };
      return { questionId: q.id, value: q.options.find((o) => o.isCorrect)!.id };
    });
    const r = await http().post(`/api/v1/practice/reading/${id}/check`).set(auth()).send({ answers, durationSec: 300 });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ correct: qs.length, total: qs.length, scorePct: 100, xp: qs.length * 2 });
    // Second try the same day: graded, no more XP.
    const wrong = answers.map((a, i) => (i === 0 ? { ...a, value: null } : a));
    const r2 = await http().post(`/api/v1/practice/reading/${id}/check`).set(auth()).send({ answers: wrong });
    expect(r2.body).toMatchObject({ correct: qs.length - 1, xp: 0 });
    expect(r2.body.items[0]).toMatchObject({ correct: false, expected: expect.any(String) });
    expect(await prisma.client.xpEvent.count({ where: { userId, reason: 'EXERCISE_CORRECT' } })).toBe(1);
    const skill = await prisma.client.skillScore.findUniqueOrThrow({ where: { userId_skill: { userId, skill: 'READING' } } });
    expect(skill.samples).toBe(2);
    const after = await http().get('/api/v1/practice/reading?level=A1').set(auth());
    expect(after.body.find((x: { id: string }) => x.id === id)).toMatchObject({ attempts: 2, best: 100 });
  });

  it('a listening view carries the script for the speech engine', async () => {
    const list = await http().get('/api/v1/practice/listening?level=A1').set(auth());
    const id = list.body[0].id;
    const v = await http().get(`/api/v1/practice/listening/${id}`).set(auth());
    expect(v.body.script).toMatch(/^Waiter: /);
    expect(v.body.body).toBeNull();
    const r = await http().post(`/api/v1/practice/listening/${id}/check`).set(auth()).send({ answers: [{ questionId: v.body.questionList[0].id, value: null }] });
    expect(r.body).toMatchObject({ correct: 0, total: v.body.questionList.length, xp: 0 });
    expect((await http().get(`/api/v1/practice/reading/${id}`).set(auth())).body.code).toBe('practice.notFound');
  });
});
