import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * End-to-end auth tests against a real PostgreSQL database (the one in DATABASE_URL).
 * Every test user uses the @e2e.test domain and is deleted afterwards.
 */
describe('Auth & protected routes (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const email = `student-${Date.now()}@e2e.test`;
  const password = 'Passw0rd!';

  const cleanup = async () => {
    // Payments keep users (onDelete: Restrict); test users may have pending orders from browser runs.
    await prisma.client.payment.deleteMany({ where: { user: { email: { endsWith: '@e2e.test' } } } });
    await prisma.client.assignment.deleteMany({ where: { createdBy: { email: { endsWith: '@e2e.test' } } } });
    await prisma.client.class.deleteMany({ where: { teacher: { email: { endsWith: '@e2e.test' } } } });
    await prisma.client.user.deleteMany({ where: { email: { endsWith: '@e2e.test' } } });
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('rejects invalid registration payload with i18n issue keys', async () => {
    const res = await http().post('/api/v1/auth/register').send({ fullName: 'A', email: 'bad', password: 'short' });
    expect(res.status).toBe(400);
    const messages = res.body.issues.map((i: { message: string }) => i.message);
    expect(messages).toEqual(expect.arrayContaining(['fullName.min', 'email.invalid', 'password.min']));
  });

  let refreshToken = '';
  let accessToken = '';

  it('registers a student and returns tokens (never the password hash)', async () => {
    const res = await http()
      .post('/api/v1/auth/register')
      .send({ fullName: 'E2E Student', email: email.toUpperCase(), password, locale: 'ru' });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email, fullName: 'E2E Student', roles: ['STUDENT'], locale: 'ru' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(res.body.tokens.accessToken).toBeTruthy();
    refreshToken = res.body.tokens.refreshToken;
    accessToken = res.body.tokens.accessToken;
  });

  it('refuses a duplicate email', async () => {
    const res = await http().post('/api/v1/auth/register').send({ fullName: 'Dup', email, password });
    expect(res.status).toBe(409);
  });

  it('protects private routes', async () => {
    expect((await http().get('/api/v1/dashboard')).status).toBe(401);
    expect((await http().get('/api/v1/dashboard').set('authorization', 'Bearer not-a-jwt')).status).toBe(401);
    const me = await http().get('/api/v1/auth/me').set('authorization', `Bearer ${accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.permissions).toContain('learning.access');
    expect(me.body.permissions).not.toContain('user.manage');
  });

  it('returns an empty-but-valid dashboard for a brand-new student (no invented data)', async () => {
    const res = await http().get('/api/v1/dashboard').set('authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.streak).toEqual({ current: 0, longest: 0, studiedToday: false });
    expect(res.body.xp).toEqual({ total: 0, thisWeek: 0 });
    expect(res.body.weekly).toHaveLength(7);
    expect(res.body.continueLearning).toBeNull();
    expect(res.body.skills).toHaveLength(6);
    expect(res.body.usesDemoContent).toBe(false);
  });

  it('rejects wrong password with a generic message', async () => {
    const res = await http().post('/api/v1/auth/login').send({ email, password: 'Wrong1234' });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('auth.invalid');
    const unknown = await http().post('/api/v1/auth/login').send({ email: 'nobody@e2e.test', password: 'Wrong1234' });
    expect(unknown.status).toBe(401);
    expect(unknown.body.code).toBe('auth.invalid');
  });

  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const first = await http().post('/api/v1/auth/refresh').send({ refreshToken });
    expect(first.status).toBe(200);
    const rotated = first.body.tokens.refreshToken as string;
    expect(rotated).not.toBe(refreshToken);

    // Replaying the old token = theft signal
    const replay = await http().post('/api/v1/auth/refresh').send({ refreshToken });
    expect(replay.status).toBe(401);

    // ...which also kills the token that was legitimately rotated
    const afterReuse = await http().post('/api/v1/auth/refresh').send({ refreshToken: rotated });
    expect(afterReuse.status).toBe(401);
  });

  it('logs in, then logout revokes the refresh token', async () => {
    const login = await http().post('/api/v1/auth/login').send({ email, password });
    expect(login.status).toBe(200);
    const token = login.body.tokens.refreshToken;
    expect((await http().post('/api/v1/auth/logout').send({ refreshToken: token })).status).toBe(204);
    expect((await http().post('/api/v1/auth/refresh').send({ refreshToken: token })).status).toBe(401);
  });

  it('updates preferences with validation', async () => {
    const auth = { authorization: `Bearer ${accessToken}` };
    const bad = await http().patch('/api/v1/users/me/preferences').set(auth).send({ dailyGoalMinutes: 7 });
    expect(bad.status).toBe(400);
    const ok = await http().patch('/api/v1/users/me/preferences').set(auth).send({ locale: 'en', theme: 'dark', dailyGoalMinutes: 30 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ locale: 'en', theme: 'dark', dailyGoalMinutes: 30 });
  });

  it('locks the account after 5 failed logins', async () => {
    const lockEmail = `lock-${Date.now()}@e2e.test`;
    await http().post('/api/v1/auth/register').send({ fullName: 'Lock Test', email: lockEmail, password });
    for (let i = 0; i < 5; i++) {
      await http().post('/api/v1/auth/login').send({ email: lockEmail, password: 'Wrong1234' });
    }
    const res = await http().post('/api/v1/auth/login').send({ email: lockEmail, password });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('auth.locked');
  });
});
