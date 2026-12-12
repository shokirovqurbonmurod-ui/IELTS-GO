import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Speaking clubs and the test centre. */
describe('Community: speaking clubs and test centre (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const cleanup = async () => {
    const users = await prisma.client.user.findMany({ where: { email: { endsWith: '@community.e2e.test' } }, select: { id: true } });
    const uid = users.map((u) => u.id);
    await prisma.client.speakingClub.deleteMany({ where: { hostId: { in: uid } } });
    await prisma.client.user.deleteMany({ where: { id: { in: uid } } });
  };
  async function user(who: string, role?: string) {
    const email = `${who}-${Date.now()}@community.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email, password: 'Passw0rd!' });
    ids[who] = r.body.user.id;
    tokens[who] = r.body.tokens.accessToken;
    if (role) {
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: ids[who]!, roleId: rr.id } });
      tokens[who] = (await http().post('/api/v1/auth/login').send({ email, password: 'Passw0rd!' })).body.tokens.accessToken;
    }
  }
  const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
  const club = (over: Record<string, unknown> = {}) => ({
    title: 'Travel talk',
    topic: 'Your best trip',
    level: 'A2',
    prompts: ['Where did you go?', 'What did you eat?'],
    startsAt: inHours(24),
    durationMin: 45,
    meetingUrl: 'https://meet.google.com/abc-defg-hij',
    capacity: 2,
    ...over,
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await user('host', 'TEACHER');
    await user('a');
    await user('b');
    await user('c');
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  let clubId = '';

  it('only hosts create clubs; input is validated', async () => {
    expect((await http().get('/api/v1/clubs')).status).toBe(401);
    expect((await http().post('/api/v1/clubs').set(as('a')).send(club())).status).toBe(403);
    const bad = await http().post('/api/v1/clubs').set(as('host')).send(club({ meetingUrl: 'http://evil.example/x' }));
    expect(bad.status).toBe(400);
    const past = await http().post('/api/v1/clubs').set(as('host')).send(club({ startsAt: inHours(-2) }));
    expect(past.body.code).toBe('club.startsAt');
    const far = await http().post('/api/v1/clubs').set(as('host')).send(club({ startsAt: inHours(24 * 90) }));
    expect(far.body.code).toBe('club.startsAt');
    const r = await http().post('/api/v1/clubs').set(as('host')).send(club());
    expect(r.status).toBe(201);
    clubId = r.body.id;
  });

  it('link is hidden until you join; capacity is enforced', async () => {
    const list = await http().get('/api/v1/clubs').set(as('a'));
    const c = list.body.find((x: { id: string }) => x.id === clubId);
    expect(c).toMatchObject({ going: 0, joined: false, isHost: false, meetingUrl: null, attendees: null, host: 'User host' });
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('host'))).body.code).toBe('club.ownClub');
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('a'))).status).toBe(200);
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('a'))).status).toBe(200); // idempotent
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('b'))).status).toBe(200);
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('c'))).body.code).toBe('club.full');
    const mine = await http().get('/api/v1/clubs?scope=mine').set(as('a'));
    expect(mine.body[0]).toMatchObject({ id: clubId, joined: true, going: 2, meetingUrl: 'https://meet.google.com/abc-defg-hij' });
    const hosting = await http().get('/api/v1/clubs?scope=hosting').set(as('host'));
    expect(hosting.body[0].attendees).toEqual(['User a', 'User b']);
  });

  it('host edits and cancels; members are notified; others cannot touch it', async () => {
    await http().delete(`/api/v1/clubs/${clubId}/join`).set(as('b'));
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('c'))).status).toBe(200);
    expect((await http().put(`/api/v1/clubs/${clubId}`).set(as('host')).send(club({ capacity: 3 }))).status).toBe(200);
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('b'))).status).toBe(200);
    expect((await http().put(`/api/v1/clubs/${clubId}`).set(as('host')).send(club({ capacity: 2 }))).body.code).toBe('club.capacityBelow');
    await http().delete(`/api/v1/clubs/${clubId}/join`).set(as('b'));
    const upd = await http().put(`/api/v1/clubs/${clubId}`).set(as('host')).send(club({ title: 'Travel stories', capacity: 5 }));
    expect(upd.status).toBe(200);
    expect(upd.body.title).toBe('Travel stories');
    expect((await http().delete(`/api/v1/clubs/${clubId}`).set(as('a'))).status).toBe(403);
    expect((await http().delete(`/api/v1/clubs/${clubId}`).set(as('host'))).status).toBe(200);
    const n = await prisma.client.notification.findMany({ where: { userId: { in: [ids.a!, ids.c!, ids.b!] } } });
    expect(n.map((x) => x.userId).sort()).toEqual([ids.a, ids.c].sort());
    expect(n[0]!.title).toContain('Travel stories');
    expect((await http().post(`/api/v1/clubs/${clubId}/join`).set(as('b'))).body.code).toBe('club.cancelled');
    const up = await http().get('/api/v1/clubs').set(as('b'));
    expect(up.body.some((x: { id: string }) => x.id === clubId)).toBe(false);
  });

  it('test centre: list, timed start (resumable), grading, XP once on pass', async () => {
    const list = await http().get('/api/v1/exams').set(as('a'));
    expect(list.status).toBe(200);
    const t = list.body.find((x: { slug: string }) => x.slug === 'grammar-sprint');
    expect(t).toMatchObject({ timeLimitMin: 5, questionCount: 10, attempts: 0, best: null, inProgress: false });

    const s = await http().post('/api/v1/exams/grammar-sprint/start').set(as('a'));
    expect(s.status).toBe(200);
    expect(s.body.questions).toHaveLength(10);
    expect(JSON.stringify(s.body)).not.toContain('isCorrect');
    expect(new Set(s.body.questions.map((q: { id: string }) => q.id)).size).toBe(10);
    const again = await http().post('/api/v1/exams/grammar-sprint/start').set(as('a'));
    expect(again.body.attemptId).toBe(s.body.attemptId);
    expect((await http().get('/api/v1/exams').set(as('a'))).body.find((x: { slug: string }) => x.slug === 'grammar-sprint').inProgress).toBe(true);

    // Another user's attempt is invisible.
    expect((await http().post(`/api/v1/exams/attempts/${s.body.attemptId}/submit`).set(as('b')).send({ answers: [] })).status).toBe(404);

    // Answer everything correctly using the bank.
    const qs = await prisma.client.question.findMany({ where: { id: { in: s.body.questions.map((q: { id: string }) => q.id) } }, include: { options: true } });
    const answers = qs.map((q) => {
      if (q.type === 'MULTIPLE_CHOICE') return { questionId: q.id, value: q.options.find((o) => o.isCorrect)!.id };
      const d = q.data as { answers?: string[] };
      return { questionId: q.id, value: d.answers![0]! };
    });
    const r = await http().post(`/api/v1/exams/attempts/${s.body.attemptId}/submit`).set(as('a')).send({ answers });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ correct: 10, total: 10, scorePct: 100, passed: true, xp: 30 });
    expect(r.body.skills[0]).toMatchObject({ skill: 'GRAMMAR', correct: 10, total: 10 });
    expect((await http().post(`/api/v1/exams/attempts/${s.body.attemptId}/submit`).set(as('a')).send({ answers })).body.code).toBe('exam.submitted');

    // Second attempt: new questions drawn, blank answers fail, no XP.
    const s2 = await http().post('/api/v1/exams/grammar-sprint/start').set(as('a'));
    expect(s2.body.attemptId).not.toBe(s.body.attemptId);
    const r2 = await http().post(`/api/v1/exams/attempts/${s2.body.attemptId}/submit`).set(as('a')).send({ answers: [] });
    expect(r2.body).toMatchObject({ correct: 0, passed: false, xp: 0 });
    const after = (await http().get('/api/v1/exams').set(as('a'))).body.find((x: { slug: string }) => x.slug === 'grammar-sprint');
    expect(after).toMatchObject({ attempts: 2, best: 100, last: { scorePct: 0, passed: false }, inProgress: false });
    const xp = await prisma.client.xpEvent.count({ where: { userId: ids.a, reason: 'EXAM_PASSED' } });
    expect(xp).toBe(1);
  });

  it('test centre: rejects foreign questions and late answers', async () => {
    const s = await http().post('/api/v1/exams/level-test-a1/start').set(as('b'));
    expect(s.body.questions).toHaveLength(20);
    const foreign = await http().post(`/api/v1/exams/attempts/${s.body.attemptId}/submit`).set(as('b')).send({ answers: [{ questionId: '00000000-0000-4000-8000-000000000000', value: 'x' }] });
    expect(foreign.body.code).toBe('exam.mismatch');
    await prisma.client.examAttempt.update({ where: { id: s.body.attemptId }, data: { deadlineAt: new Date(Date.now() - 10 * 60_000) } });
    expect((await http().post(`/api/v1/exams/attempts/${s.body.attemptId}/submit`).set(as('b')).send({ answers: [] })).body.code).toBe('exam.expired');
    expect((await http().post('/api/v1/exams/nope/start').set(as('b'))).body.code).toBe('exam.notFound');
  });
});
