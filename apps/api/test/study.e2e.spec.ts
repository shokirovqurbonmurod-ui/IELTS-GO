import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Grammar Academy, vocabulary SRS and the progress report. */
describe('Study: grammar, vocabulary, progress (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  const http = () => request(app.getHttpServer());
  const auth = () => ({ authorization: `Bearer ${token}` });
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@study.e2e.test' } } });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    const r = await http().post('/api/v1/auth/register').send({ fullName: 'Study User', email: `s-${Date.now()}@study.e2e.test`, password: 'Passw0rd!' });
    token = r.body.tokens.accessToken;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('requires login', async () => {
    expect((await http().get('/api/v1/grammar')).status).toBe(401);
    expect((await http().get('/api/v1/vocabulary')).status).toBe(401);
  });

  it('lists grammar topics from the course (no demo rows) and opens one with neighbours', async () => {
    const list = await http().get('/api/v1/grammar').set(auth());
    expect(list.status).toBe(200);
    expect(list.body.length).toBeGreaterThanOrEqual(2);
    expect(list.body.some((t: { slug: string }) => t.slug === 'verb-to-be-present')).toBe(false);
    const first = list.body[0];
    expect(first.lesson).toMatchObject({ completed: false });
    const d = await http().get(`/api/v1/grammar/${first.slug}`).set(auth());
    expect(d.status).toBe(200);
    expect(d.body.explanation.uz.length).toBeGreaterThan(20);
    expect(d.body.rules.length).toBeGreaterThan(0);
    expect(d.body.prev).toBeNull();
    expect(d.body.next).toMatchObject({ slug: list.body[1].slug });
    expect((await http().get('/api/v1/grammar/nope').set(auth())).body.code).toBe('grammar.notFound');
  });

  it('vocabulary: list, review with SM-2, XP once per word per day, saved filter', async () => {
    const list = await http().get('/api/v1/vocabulary?level=A1').set(auth());
    expect(list.status).toBe(200);
    expect(list.body.stats.started).toBe(0);
    const w = list.body.words.find((x: { lemma: string }) => x.lemma === 'Uzbekistan');
    expect(w).toMatchObject({ uz: 'O‘zbekiston', level: 'A1', status: null, unit: { number: 1 } });
    expect((await http().get('/api/v1/vocabulary?level=Z9').set(auth())).status).toBe(400);

    const q = await http().get('/api/v1/vocabulary/review').set(auth());
    expect(q.body.cards.length).toBe(10);
    expect(q.body.cards.every((c: { isNew: boolean }) => c.isNew)).toBe(true);

    const r1 = await http().post('/api/v1/vocabulary/review').set(auth()).send({ wordId: w.id, grade: 'good' });
    expect(r1.body).toMatchObject({ status: 'LEARNING', intervalDays: 1, xp: 2 });
    const r2 = await http().post('/api/v1/vocabulary/review').set(auth()).send({ wordId: w.id, grade: 'good' });
    expect(r2.body).toMatchObject({ status: 'REVIEW', intervalDays: 6, xp: 0 });
    const r3 = await http().post('/api/v1/vocabulary/review').set(auth()).send({ wordId: w.id, grade: 'again' });
    expect(r3.body).toMatchObject({ status: 'LEARNING', intervalDays: 0 });
    expect((await http().post('/api/v1/vocabulary/review').set(auth()).send({ wordId: w.id, grade: 'meh' })).status).toBe(400);

    expect((await http().post(`/api/v1/vocabulary/${w.id}/save`).set(auth())).body.saved).toBe(true);
    const saved = await http().get('/api/v1/vocabulary?filter=saved').set(auth());
    expect(saved.body.words.map((x: { id: string }) => x.id)).toEqual([w.id]);
    const after = await http().get('/api/v1/vocabulary').set(auth());
    expect(after.body.stats.started).toBe(1);
  });

  it('progress report counts the real activity', async () => {
    const p = await http().get('/api/v1/progress').set(auth());
    expect(p.status).toBe(200);
    expect(p.body.days).toHaveLength(28);
    expect(p.body.totals.xp).toBe(2);
    expect(p.body.totals.words).toBe(1);
    expect(p.body.days.at(-1).xp).toBe(2);
    expect(p.body.courses.find((c: { slug: string }) => c.slug === 'a1-beginner')).toMatchObject({ done: 0 });
  });
});
