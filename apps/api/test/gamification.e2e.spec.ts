import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { addDays, toLocalIsoDate, weekStartOf } from '@ea/shared';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type Q = { id: string };
type Ex = { id: string; questions: Q[] };

/** Coins, missions, badges, streak freezes and the weekly league against the real DB. */
describe('Gamification (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  let userId = '';
  const http = () => request(app.getHttpServer());
  const auth = () => ({ authorization: `Bearer ${token}` });
  const cleanup = async () => {
    await prisma.client.user.deleteMany({ where: { email: { endsWith: '@gam.e2e.test' } } });
    await prisma.client.leagueGroup.deleteMany({ where: { members: { none: {} } } });
  };
  const today = toLocalIsoDate(new Date(), 'Asia/Tashkent');
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

  async function answersFor(ex: Ex) {
    const rows = await prisma.client.question.findMany({ where: { id: { in: ex.questions.map((q) => q.id) } }, include: { options: true } });
    return rows.map((r) => {
      const data = r.data as { answers?: string[]; answer?: string; minWords?: number } | null;
      if (r.type === 'MULTIPLE_CHOICE' || r.type === 'TRUE_FALSE_NOT_GIVEN') return { questionId: r.id, value: r.options.find((o) => o.isCorrect)!.id };
      if (r.type === 'GAP_FILL') return { questionId: r.id, value: data!.answers![0]! };
      if (r.type === 'ORDERING') return { questionId: r.id, value: data!.answer! };
      if (r.type === 'OPEN_WRITING') return { questionId: r.id, value: Array.from({ length: data!.minWords! }, (_, i) => `word${i}`).join(' ') };
      return { questionId: r.id, value: 'done' };
    });
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    const res = await http().post('/api/v1/auth/register').send({ fullName: 'Gamer Test', email: `gamer-${Date.now()}@gam.e2e.test`, password: 'Passw0rd!' });
    token = res.body.tokens.accessToken;
    userId = res.body.user.id;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('starts empty: level 1, no coins, badges listed with progress', async () => {
    const s = await http().get('/api/v1/gamification').set(auth());
    expect(s.status).toBe(200);
    expect(s.body.level).toMatchObject({ level: 1, totalXp: 0 });
    expect(s.body.coins).toBe(0);
    expect(s.body.missions).toHaveLength(3);
    expect(s.body.achievements.length).toBeGreaterThanOrEqual(10);
    expect(s.body.achievements.every((a: { earnedAt: string | null }) => a.earnedAt === null)).toBe(true);
  });

  it('first lesson → badge + coins, mission progress, claim once', async () => {
    const path = await http().get('/api/v1/learning/path').set(auth());
    const lessonId = path.body.courses.find((c: { slug: string }) => c.slug === 'a1-beginner').units[0].lessons[0].id;
    const lesson = await http().get(`/api/v1/lessons/${lessonId}`).set(auth());
    for (const ex of lesson.body.exercises as Ex[]) {
      await http().post(`/api/v1/lessons/${lessonId}/exercises/${ex.id}/attempts`).set(auth()).send({ answers: await answersFor(ex) });
    }
    const done = await http().post(`/api/v1/lessons/${lessonId}/complete`).set(auth()).send({ timeSpentSec: 20 });
    expect(done.body.achievements).toContain('first_lesson');

    const s = await http().get('/api/v1/gamification').set(auth());
    expect(s.body.coins).toBe(10);
    expect(s.body.level.totalXp).toBe(20);
    expect(s.body.achievements.find((a: { key: string }) => a.key === 'first_lesson').earnedAt).not.toBeNull();
    expect(s.body.newlyEarned).toEqual([]); // awarded only once
    expect(s.body.streak).toMatchObject({ current: 1, studiedToday: true });

    const xpMission = s.body.missions.find((m: { key: string }) => m.key === 'xp');
    const lessons = s.body.missions.find((m: { key: string }) => m.key === 'lessons');
    expect(lessons.progress).toBe(Math.min(1, lessons.target));
    // XP mission target is 30/50/80; 20 XP is never enough → refused
    expect(xpMission.progress).toBe(20);
    expect((await http().post('/api/v1/gamification/missions/xp/claim').set(auth())).status).toBe(409);
    if (lessons.target === 1) {
      const c1 = await http().post('/api/v1/gamification/missions/lessons/claim').set(auth());
      expect(c1.status).toBe(200);
      expect(c1.body.coins).toBe(20);
      expect((await http().post('/api/v1/gamification/missions/lessons/claim').set(auth())).body.code).toBe('mission.claimed');
    }
    expect((await http().post('/api/v1/gamification/missions/hack/claim').set(auth())).status).toBe(400);
  });

  it('shop: not enough coins, then buy a freeze that covers a missed day', async () => {
    await prisma.client.coinTransaction.deleteMany({ where: { userId, reason: 'DAILY_MISSION' } });
    const poor = await http().post('/api/v1/gamification/shop/streak-freeze').set(auth());
    expect(poor.body.code).toBe('shop.notEnoughCoins');
    await prisma.client.coinTransaction.create({ data: { userId, amount: 100, reason: 'ADMIN_ADJUSTMENT', sourceKey: 'test:topup' } });
    const buy = await http().post('/api/v1/gamification/shop/streak-freeze').set(auth());
    expect(buy.status).toBe(200);
    expect(buy.body).toEqual({ coins: 60, freezes: 1 });

    // studied 3 and 2 days ago, missed yesterday, studied today → the freeze covers yesterday
    for (const d of [addDays(today, -3), addDays(today, -2)]) {
      await prisma.client.dailyActivity.create({ data: { userId, date: day(d), minutes: 10 } });
    }
    const s = await http().get('/api/v1/gamification').set(auth());
    expect(s.body.streak.freezes).toBe(0);
    expect(s.body.streak.frozenDates).toContain(addDays(today, -1));
    expect(s.body.streak.current).toBe(3);
    const dash = await http().get('/api/v1/dashboard').set(auth());
    expect(dash.body.streak.current).toBe(3);
    expect(s.body.achievements.find((a: { key: string }) => a.key === 'streak_3').earnedAt).not.toBeNull();
  });

  it('league: last week is settled (promotion + prize), this week joins the new tier', async () => {
    const thisWeek = weekStartOf(today);
    const lastWeek = addDays(thisWeek, -7);
    const g = await prisma.client.leagueGroup.create({ data: { weekStart: day(lastWeek), tier: 'BRONZE' } });
    await prisma.client.leagueMember.create({ data: { groupId: g.id, userId, weekStart: day(lastWeek) } });
    await prisma.client.xpEvent.create({
      data: { userId, reason: 'ADMIN_ADJUSTMENT', amount: 40, sourceType: 'test', sourceId: 'lastweek', createdAt: new Date(`${lastWeek}T12:00:00+05:00`) },
    });
    const before = (await http().get('/api/v1/gamification').set(auth())).body.coins;

    const l = await http().get('/api/v1/gamification/league').set(auth());
    expect(l.status).toBe(200);
    expect(l.body.lastWeek).toMatchObject({ rank: 1, xp: 40, oldTier: 'BRONZE', newTier: 'SILVER', coins: 100 });
    expect(l.body.tier).toBe('SILVER');
    expect(l.body.joined).toBe(true);
    expect(l.body.standings.find((r: { isMe: boolean }) => r.isMe)).toMatchObject({ rank: 1, xp: 20, name: 'Gamer T.' });

    const after = (await http().get('/api/v1/gamification').set(auth())).body.coins;
    expect(after - before).toBe(100);
    // settling again changes nothing
    await http().get('/api/v1/gamification/league').set(auth());
    expect((await http().get('/api/v1/gamification').set(auth())).body.coins).toBe(after);
    await prisma.client.leagueGroup.deleteMany({ where: { id: g.id } });
  });
});
