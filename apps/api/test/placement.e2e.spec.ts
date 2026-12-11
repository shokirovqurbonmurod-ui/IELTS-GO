import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Onboarding + staged placement test against the real database (seeded placement-v1 bank). */
describe('Onboarding & placement (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  let otherToken = '';
  const stamp = Date.now();

  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@placement.e2e.test' } } });
  const http = () => request(app.getHttpServer());
  const auth = (t = token) => ({ authorization: `Bearer ${t}` });

  async function register(name: string) {
    const res = await http()
      .post('/api/v1/auth/register')
      .send({ fullName: name, email: `${name.toLowerCase().replace(/\s/g, '')}-${stamp}@placement.e2e.test`, password: 'Passw0rd!' });
    expect(res.status).toBe(201);
    return res.body.tokens.accessToken as string;
  }

  /** Test-only oracle: the correct option for each served question, read straight from the DB. */
  async function correctOptions(questionIds: string[]) {
    const opts = await prisma.client.questionOption.findMany({ where: { questionId: { in: questionIds }, isCorrect: true } });
    return new Map(opts.map((o) => [o.questionId, o.id]));
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    token = await register('Placement Student');
    otherToken = await register('Other Student');
  });

  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('requires authentication', async () => {
    expect((await http().get('/api/v1/placement')).status).toBe(401);
    expect((await http().post('/api/v1/users/me/onboarding').send({})).status).toBe(401);
  });

  it('validates onboarding: IELTS goal needs a target band', async () => {
    const base = { goal: 'IELTS', targetLevel: 'B2', dailyWordGoal: 50, dailyGoalMinutes: 30 };
    const bad = await http().post('/api/v1/users/me/onboarding').set(auth()).send(base);
    expect(bad.status).toBe(400);
    expect(bad.body.issues.map((i: { message: string }) => i.message)).toContain('ieltsBand.required');

    const dash0 = await http().get('/api/v1/dashboard').set(auth());
    expect(dash0.body.user.onboarded).toBe(false);

    const ok = await http().post('/api/v1/users/me/onboarding').set(auth()).send({ ...base, targetIeltsBand: 7 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ learningGoal: 'IELTS', targetLevel: 'B2', targetIeltsBand: 7, dailyWordGoal: 50, dailyGoalMinutes: 30 });
    const dash = await http().get('/api/v1/dashboard').set(auth());
    expect(dash.body.user.onboarded).toBe(true);
  });

  let attemptId = '';
  let a1Questions: { id: string; options: { id: string }[] }[] = [];

  it('starts at A1 with 6 questions and never leaks the answers', async () => {
    expect((await http().get('/api/v1/placement').set(auth())).body).toEqual({ status: 'not_started' });
    const res = await http().post('/api/v1/placement/start').set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'in_progress', level: 'A1', blockIndex: 0, totalBlocks: 5 });
    expect(res.body.questions).toHaveLength(6);
    expect(res.body.questions[0].options).toHaveLength(4);
    expect(JSON.stringify(res.body)).not.toMatch(/isCorrect|explanation/);
    attemptId = res.body.attemptId;
    a1Questions = res.body.questions;

    // Starting again resumes the same attempt with the same order.
    const again = await http().post('/api/v1/placement/start').set(auth());
    expect(again.body.attemptId).toBe(attemptId);
    expect(again.body.questions.map((q: { id: string }) => q.id)).toEqual(a1Questions.map((q) => q.id));
  });

  it('rejects answers that do not match the served block, and other users', async () => {
    const partial = await http()
      .post(`/api/v1/placement/${attemptId}/blocks`)
      .set(auth())
      .send({ answers: [{ questionId: a1Questions[0]!.id, optionId: null }] });
    expect(partial.status).toBe(409);
    expect(partial.body.code).toBe('placement.blockMismatch');

    const answers = a1Questions.map((q) => ({ questionId: q.id, optionId: null }));
    const foreign = await http().post(`/api/v1/placement/${attemptId}/blocks`).set(auth(otherToken)).send({ answers });
    expect(foreign.status).toBe(404);

    const wrongOption = a1Questions.map((q, i) => ({ questionId: q.id, optionId: a1Questions[(i + 1) % 6]!.options[0]!.id }));
    const bad = await http().post(`/api/v1/placement/${attemptId}/blocks`).set(auth()).send({ answers: wrongOption });
    expect(bad.status).toBe(409);
    expect(bad.body.code).toBe('placement.badOption');
  });

  it('passing A1 moves to A2; failing A2 finishes with an A1 estimate', async () => {
    const key = await correctOptions(a1Questions.map((q) => q.id));
    const r1 = await http()
      .post(`/api/v1/placement/${attemptId}/blocks`)
      .set(auth())
      .send({ answers: a1Questions.map((q) => ({ questionId: q.id, optionId: key.get(q.id)! })) });
    expect(r1.status).toBe(200);
    expect(r1.body).toMatchObject({ status: 'in_progress', level: 'A2', blockIndex: 1 });
    const a2 = r1.body.questions as { id: string }[];
    expect(a2.some((q) => a1Questions.some((p) => p.id === q.id))).toBe(false);

    const r2 = await http()
      .post(`/api/v1/placement/${attemptId}/blocks`)
      .set(auth())
      .send({ answers: a2.map((q) => ({ questionId: q.id, optionId: null })) });
    expect(r2.status).toBe(200);
    expect(r2.body.status).toBe('done');
    expect(r2.body.result.estimate).toMatchObject({ level: 'A1', starter: false, correct: 6, total: 12, nextLevelProgressPct: 0 });
    expect(r2.body.result.blocks).toEqual([
      { level: 'A1', correct: 6, total: 6 },
      { level: 'A2', correct: 0, total: 6 },
    ]);

    const profile = await http().get('/api/v1/users/me/profile').set(auth());
    expect(profile.body.currentLevel).toBe('A1');
    expect(profile.body.placementCompletedAt).toBeTruthy();
    const dash = await http().get('/api/v1/dashboard').set(auth());
    expect(dash.body.user.placementCompleted).toBe(true);

    const again = await http()
      .post(`/api/v1/placement/${attemptId}/blocks`)
      .set(auth())
      .send({ answers: a2.map((q) => ({ questionId: q.id, optionId: null })) });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('placement.finished');

    expect((await http().get('/api/v1/placement').set(auth())).body.status).toBe('done');
  });

  it('can be retaken: a new attempt starts at A1', async () => {
    const res = await http().post('/api/v1/placement/start').set(auth());
    expect(res.body.status).toBe('in_progress');
    expect(res.body.attemptId).not.toBe(attemptId);
    expect(res.body.level).toBe('A1');
  });
});
