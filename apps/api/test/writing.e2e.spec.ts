import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AiClient } from '../src/ai/ai-client.js';

/** Writing studio + teacher review of AI feedback. Claude is a fake: no key, no network. */
describe('Writing studio (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const fake = {
    available: true,
    model: 'claude-opus-5-5',
    chat: vi.fn(),
    structured: vi.fn(async () => ({
      ok: true as const,
      value: {
        summary: 'Aniq javob.',
        band: null,
        cefr: 'B1',
        criteria: [
          { key: 'task', score: 6, comment: 'ok' },
          { key: 'coherence', score: 5.8, comment: 'ok' },
          { key: 'vocabulary', score: 5.5, comment: 'ok' },
          { key: 'grammar', score: 6.5, comment: 'ok' },
        ],
        corrections: [{ original: 'peoples', corrected: 'people', why: 'plural' }],
        vocabulary: [{ basic: 'big', better: 'significant', example: 'a significant rise' }],
        improved: 'Overall, cycling rose sharply.',
      },
      inputTokens: 1500,
      outputTokens: 600,
      model: 'claude-opus-5-5',
    })),
  };
  const cleanup = async () => {
    const users = await prisma.client.user.findMany({ where: { email: { endsWith: '@writing.e2e.test' } }, select: { id: true } });
    const uid = users.map((u) => u.id);
    await prisma.client.class.deleteMany({ where: { teacherId: { in: uid } } });
    await prisma.client.writingSubmission.deleteMany({ where: { userId: { in: uid } } });
    await prisma.client.user.deleteMany({ where: { id: { in: uid } } });
  };
  async function user(who: string, role?: string) {
    const email = `${who}-${Date.now()}@writing.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email, password: 'Passw0rd!' });
    ids[who] = r.body.user.id;
    tokens[who] = r.body.tokens.accessToken;
    if (role) {
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: ids[who]!, roleId: rr.id } });
      tokens[who] = (await http().post('/api/v1/auth/login').send({ email, password: 'Passw0rd!' })).body.tokens.accessToken;
    }
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(AiClient).useValue(fake).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await user('teach', 'TEACHER');
    await user('other', 'TEACHER');
    await user('s1');
    const c = await http().post('/api/v1/mentor/classes').set(as('teach')).send({ name: 'Writing group', level: 'B1', scheduleDays: [2], scheduleTime: '18:00', durationMin: 60 });
    await http().post('/api/v1/classes/join').set(as('s1')).send({ code: c.body.joinCode }).expect(200);
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  let emailTask = '';
  let chartTask = '';
  let feedbackId = '';
  let subId = '';

  it('lists published tasks with filters; Task 1 carries chart data and tips', async () => {
    expect((await http().get('/api/v1/writing/tasks')).status).toBe(401);
    const all = await http().get('/api/v1/writing/tasks').set(as('s1'));
    expect(all.body.length).toBeGreaterThanOrEqual(18);
    expect(all.body[0].kind).toBe('SENTENCE');
    const t1 = await http().get('/api/v1/writing/tasks?kind=IELTS_TASK1').set(as('s1'));
    expect(t1.body.length).toBe(4);
    expect(t1.body.every((t: { chart: unknown }) => t.chart)).toBe(true);
    chartTask = t1.body.find((t: { chart: { type: string } }) => t.chart.type === 'line').id;
    expect((await http().get('/api/v1/writing/tasks?kind=NOPE').set(as('s1'))).status).toBe(400);
    const em = await http().get('/api/v1/writing/tasks?kind=EMAIL&level=B1').set(as('s1'));
    expect(em.body).toHaveLength(1);
    emailTask = em.body[0].id;
    expect(em.body[0].tips.length).toBeGreaterThan(0);
  });

  it('autosaves one draft per task and restores it', async () => {
    const d1 = await http().put(`/api/v1/writing/tasks/${emailTask}/draft`).set(as('s1')).send({ text: 'Dear Sir or Madam,' });
    expect(d1.status).toBe(200);
    expect(d1.body.words).toBe(4);
    await http().put(`/api/v1/writing/tasks/${emailTask}/draft`).set(as('s1')).send({ text: 'Dear Sir or Madam, I would like to join.' }).expect(200);
    expect(await prisma.client.writingSubmission.count({ where: { userId: ids.s1, status: 'DRAFT' } })).toBe(1);
    const t = await http().get(`/api/v1/writing/tasks/${emailTask}`).set(as('s1'));
    expect(t.body.draft.text).toContain('I would like to join');
    expect((await http().put(`/api/v1/writing/tasks/${emailTask}/draft`).set(as('s1')).send({ text: 'x'.repeat(12001) })).body.issues[0].message).toBe('writing.tooLong');
    expect((await http().get('/api/v1/writing/tasks/00000000-0000-0000-0000-000000000000').set(as('s1'))).body.code).toBe('writing.notFound');
  });

  it('short text: saved, no XP, AI feedback skipped on request', async () => {
    expect((await http().post(`/api/v1/writing/tasks/${emailTask}/submissions`).set(as('s1')).send({ text: '  ' })).body.issues[0].message).toBe('writing.empty');
    const r = await http().post(`/api/v1/writing/tasks/${emailTask}/submissions`).set(as('s1')).send({ text: 'Dear Sir or Madam, I would like to join.', feedback: false });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ xp: 0, feedback: null, feedbackNote: 'skipped', wordCount: 9 });
    expect(await prisma.client.writingSubmission.count({ where: { userId: ids.s1, status: 'DRAFT' } })).toBe(0); // the draft became the submission
  });

  it('full Task 1 answer: XP once per day, chart data sent to the model, feedback clamped and stored', async () => {
    const text = Array.from({ length: 16 }, () => 'Overall, cycling to work rose sharply while car use fell.').join(' ');
    const r = await http().post(`/api/v1/writing/tasks/${chartTask}/submissions`).set(as('s1')).send({ text, seconds: 900 });
    expect(r.body.xp).toBe(15);
    expect(r.body.wordCount).toBeGreaterThanOrEqual(150);
    expect(r.body.feedback.criteria.map((c: { score: number }) => c.score)).toEqual([6, 6, 5.5, 6.5]);
    expect(r.body.feedback.band).toBe(6); // IELTS task: band filled from the criteria when the model gives none
    expect(r.body.score).toBe(6);
    expect(r.body.review).toBeNull();
    const [system, userMsg] = fake.structured.mock.calls.at(-1) as unknown as [string, string];
    expect(system).toContain('Task Achievement');
    expect(system).toContain('Uzbek');
    expect(userMsg).toContain('Bicycle: 2000=5');
    subId = r.body.id;
    const again = await http().post(`/api/v1/writing/tasks/${chartTask}/submissions`).set(as('s1')).send({ text, feedback: false });
    expect(again.body.xp).toBe(0);
    expect(await prisma.client.xpEvent.count({ where: { userId: ids.s1, reason: 'WRITING_SUBMITTED' } })).toBe(1);
    const usage = await prisma.client.aiUsage.findFirstOrThrow({ where: { userId: ids.s1 } });
    expect(usage.messages).toBe(1);
    const h = await http().get(`/api/v1/writing/submissions?task=${chartTask}`).set(as('s1'));
    expect(h.body).toHaveLength(2);
    const list = await http().get('/api/v1/writing/tasks?kind=IELTS_TASK1').set(as('s1'));
    expect(list.body.find((t: { id: string }) => t.id === chartTask)).toMatchObject({ attempts: 2, best: 6 });
  });

  it('AI unavailable or failing: honest note, message refunded', async () => {
    fake.structured.mockResolvedValueOnce({ ok: false, reason: 'failed' } as never);
    const r = await http().post(`/api/v1/writing/tasks/${emailTask}/submissions`).set(as('s1')).send({ text: 'Hello there, a short note.' });
    expect(r.body.feedbackNote).toBe('failed');
    expect((await prisma.client.aiUsage.findFirstOrThrow({ where: { userId: ids.s1 } })).messages).toBe(1);
    fake.available = false;
    const u = await http().post(`/api/v1/writing/tasks/${emailTask}/submissions`).set(as('s1')).send({ text: 'Hello again.' });
    expect(u.body.feedbackNote).toBe('unavailable');
    fake.available = true;
  });

  it('submissions are private', async () => {
    expect((await http().get(`/api/v1/writing/submissions/${subId}`).set(as('s1'))).status).toBe(200);
    expect((await http().get(`/api/v1/writing/submissions/${subId}`).set(as('other'))).body.code).toBe('writing.submissionNotFound');
  });

  it('teacher reviews students of own groups; others see nothing; student sees the result', async () => {
    expect((await http().get('/api/v1/mentor/reviews').set(as('s1'))).status).toBe(403);
    expect((await http().get('/api/v1/mentor/reviews').set(as('other'))).body).toHaveLength(0);
    const q = await http().get('/api/v1/mentor/reviews').set(as('teach'));
    expect(q.body).toHaveLength(1);
    expect(q.body[0]).toMatchObject({ student: 'User s1', status: 'PENDING', score: 6 });
    feedbackId = q.body[0].feedbackId;
    expect((await http().get(`/api/v1/mentor/reviews/${feedbackId}`).set(as('other'))).body.code).toBe('review.notFound');
    const d = await http().get(`/api/v1/mentor/reviews/${feedbackId}`).set(as('teach'));
    expect(d.body.text).toContain('cycling');
    expect(d.body.feedback.corrections).toHaveLength(1);
    expect((await http().post(`/api/v1/mentor/reviews/${feedbackId}`).set(as('teach')).send({ status: 'ADJUSTED' })).body.issues[0].message).toBe('review.score');
    const r = await http().post(`/api/v1/mentor/reviews/${feedbackId}`).set(as('teach')).send({ status: 'ADJUSTED', adjustedScore: 6.5, note: 'Overview yaxshi, raqamlar aniq.' });
    expect(r.status).toBe(200);
    expect(r.body.review).toMatchObject({ status: 'ADJUSTED', adjustedScore: 6.5, reviewer: 'User teach' });
    expect((await http().get('/api/v1/mentor/reviews').set(as('teach'))).body).toHaveLength(0);
    expect((await http().get('/api/v1/mentor/reviews?status=ALL').set(as('teach'))).body).toHaveLength(1);
    const s = await http().get(`/api/v1/writing/submissions/${subId}`).set(as('s1'));
    expect(s.body).toMatchObject({ score: 6.5, review: { status: 'ADJUSTED', note: 'Overview yaxshi, raqamlar aniq.' } });
    const n = await prisma.client.notification.findFirst({ where: { userId: ids.s1, type: 'FEEDBACK' } });
    expect(n?.link).toBe(`/writing/${subId}`);
    await http().post(`/api/v1/mentor/reviews/${feedbackId}`).set(as('teach')).send({ status: 'REJECTED', note: 'AI xato baholadi.' }).expect(200);
    expect((await http().get(`/api/v1/writing/submissions/${subId}`).set(as('s1'))).body.score).toBeNull();
  });
});
