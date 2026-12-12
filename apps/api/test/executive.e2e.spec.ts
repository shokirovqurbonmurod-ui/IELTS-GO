import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Executive dashboard: analytics permission only, every tile counted from records. */
describe('Executive KPIs (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@exec.e2e.test' } } });
  async function user(who: string, role?: string) {
    const email = `${who}-${Date.now()}@exec.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email, password: 'Passw0rd!' });
    tokens[who] = r.body.tokens.accessToken;
    if (role) {
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: r.body.user.id, roleId: rr.id } });
      tokens[who] = (await http().post('/api/v1/auth/login').send({ email, password: 'Passw0rd!' })).body.tokens.accessToken;
    }
  }
  const tile = (body: { sections: { key: string; tiles: { key: string; value: number }[] }[] }, sec: string, key: string) =>
    body.sections.find((s) => s.key === sec)!.tiles.find((t) => t.key === key)!;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await user('fin', 'FINANCE');
    await user('stu');
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('is limited to analytics roles', async () => {
    expect((await http().get('/api/v1/admin/executive')).status).toBe(401);
    expect((await http().get('/api/v1/admin/executive').set({ authorization: `Bearer ${tokens.stu}` })).status).toBe(403);
  });

  it('returns every section with numbers from the database', async () => {
    const r = await http().get('/api/v1/admin/executive').set({ authorization: `Bearer ${tokens.fin}` }).expect(200);
    expect(r.body.sections.map((s: { key: string }) => s.key)).toEqual(['growth', 'engagement', 'learning', 'revenue', 'teaching', 'community', 'platform']);
    expect(r.body.daily).toHaveLength(30);
    const total = await prisma.client.user.count({ where: { status: { not: 'DELETED' } } });
    expect(tile(r.body, 'growth', 'totalUsers').value).toBe(total);
    const since = new Date(Date.now() - 7 * 86_400_000);
    expect(tile(r.body, 'growth', 'signups7').value).toBe(await prisma.client.user.count({ where: { createdAt: { gte: since } } }));
    expect(tile(r.body, 'platform', 'openReports').value).toBe(await prisma.client.chatReport.count({ where: { status: 'OPEN' } }));
    const todaySignups = r.body.daily.at(-1).signups;
    expect(todaySignups).toBeGreaterThanOrEqual(2);
    for (const s of r.body.sections) for (const t of s.tiles) expect(t.value === null || Number.isFinite(t.value)).toBe(true);
  });
});
