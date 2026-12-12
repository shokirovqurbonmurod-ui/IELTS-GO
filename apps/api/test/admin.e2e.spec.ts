import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Admin panel: stats, users, the dynamic role builder and its privilege-escalation rules. */
describe('Admin (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const refresh: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const emails: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const cleanup = async () => {
    await prisma.client.user.deleteMany({ where: { email: { endsWith: '@admin.e2e.test' } } });
    await prisma.client.role.deleteMany({ where: { name: { startsWith: 'E2E_' } } });
  };
  const login = async (who: string) => {
    const r = await http().post('/api/v1/auth/login').send({ email: emails[who], password: 'Passw0rd!' });
    tokens[who] = r.body.tokens?.accessToken;
    refresh[who] = r.body.tokens?.refreshToken;
    return r;
  };
  async function user(who: string, role?: string) {
    emails[who] = `${who}-${Date.now()}@admin.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email: emails[who], password: 'Passw0rd!' });
    ids[who] = r.body.user.id;
    tokens[who] = r.body.tokens.accessToken;
    refresh[who] = r.body.tokens.refreshToken;
    if (role) {
      // Extra role → log in again so the token carries it (login is rate-limited, so only here).
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: ids[who]!, roleId: rr.id } });
      await login(who);
    }
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await user('boss', 'SUPER_ADMIN');
    await user('adm', 'ADMIN');
    await user('stu');
    await user('fin', 'FINANCE');
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('stats: analytics.view only', async () => {
    expect((await http().get('/api/v1/admin/stats').set(as('stu'))).status).toBe(403);
    const r = await http().get('/api/v1/admin/stats').set(as('adm'));
    expect(r.status).toBe(200);
    expect(r.body.users.total).toBeGreaterThanOrEqual(4);
    expect(r.body.signups14d).toHaveLength(14);
    expect((await http().get('/api/v1/admin/stats').set(as('fin'))).status).toBe(200);
  });

  it('users: search, suspend ends sessions, reactivate', async () => {
    const list = await http().get('/api/v1/admin/users').query({ q: emails.stu }).set(as('adm'));
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0]).toMatchObject({ email: emails.stu, roles: ['STUDENT'], plan: 'FREE' });
    expect((await http().get('/api/v1/admin/users').set(as('fin'))).status).toBe(403);

    const stuLogin = await login('stu');
    const rt = stuLogin.body.tokens.refreshToken;
    expect((await http().post(`/api/v1/admin/users/${ids.stu}/status`).set(as('adm')).send({ status: 'SUSPENDED' })).status).toBe(200);
    expect((await login('stu')).body.code).toBe('auth.disabled');
    expect((await http().post('/api/v1/auth/refresh').send({ refreshToken: rt })).status).toBe(401);
    await http().post(`/api/v1/admin/users/${ids.stu}/status`).set(as('adm')).send({ status: 'ACTIVE' }).expect(200);
    expect((await login('stu')).status).toBe(200);
  });

  it('users: no self-changes, no acting on someone with more rights', async () => {
    expect((await http().post(`/api/v1/admin/users/${ids.adm}/status`).set(as('adm')).send({ status: 'SUSPENDED' })).body.code).toBe('admin.self');
    expect((await http().post(`/api/v1/admin/users/${ids.boss}/status`).set(as('adm')).send({ status: 'SUSPENDED' })).body.code).toBe('admin.outranked');
    // ADMIN has no role.manage
    expect((await http().put(`/api/v1/admin/users/${ids.stu}/roles`).set(as('adm')).send({ roles: ['ADMIN'] })).status).toBe(403);
  });

  it('role builder: custom role grants exactly its permissions', async () => {
    const roles = await http().get('/api/v1/admin/roles').set(as('boss'));
    expect(roles.body.find((r: { name: string }) => r.name === 'SUPER_ADMIN').system).toBe(true);
    const created = await http().post('/api/v1/admin/roles').set(as('boss')).send({ name: 'e2e_analyst', description: 'Reads stats', permissions: ['analytics.view'] });
    expect(created.status).toBe(201);
    expect((await http().post('/api/v1/admin/roles').set(as('boss')).send({ name: 'E2E_ANALYST', permissions: ['analytics.view'] })).body.code).toBe('role.exists');
    expect((await http().post('/api/v1/admin/roles').set(as('boss')).send({ name: 'ADMIN', permissions: ['analytics.view'] })).body.code).toBe('role.exists');
    await http().put(`/api/v1/admin/users/${ids.stu}/roles`).set(as('boss')).send({ roles: ['STUDENT', 'E2E_ANALYST'] }).expect(200);
    await login('stu');
    const me = await http().get('/api/v1/auth/me').set(as('stu'));
    expect(me.body.roles.sort()).toEqual(['E2E_ANALYST', 'STUDENT']);
    expect((await http().get('/api/v1/admin/stats').set(as('stu'))).status).toBe(200);
    expect((await http().get('/api/v1/admin/users').set(as('stu'))).status).toBe(403);

    // In use → cannot delete; after unassigning → can.
    expect((await http().delete(`/api/v1/admin/roles/${created.body.id}`).set(as('boss'))).body.code).toBe('role.inUse');
    await http().put(`/api/v1/admin/users/${ids.stu}/roles`).set(as('boss')).send({ roles: ['STUDENT'] }).expect(200);
    await http().delete(`/api/v1/admin/roles/${created.body.id}`).set(as('boss')).expect(204);

    const sys = roles.body.find((r: { name: string }) => r.name === 'TEACHER');
    expect((await http().put(`/api/v1/admin/roles/${sys.id}`).set(as('boss')).send({ name: 'TEACHER', permissions: ['learning.access'] })).body.code).toBe('role.system');
  });

  it('role builder: nobody grants rights they do not hold', async () => {
    const r = await http()
      .post('/api/v1/admin/roles')
      .set(as('boss'))
      .send({ name: 'E2E_HR', permissions: ['learning.access', 'ai.use', 'user.manage', 'role.manage'] });
    await http().put(`/api/v1/admin/users/${ids.stu}/roles`).set(as('boss')).send({ roles: ['E2E_HR'] }).expect(200);
    await login('stu');
    // Can manage users and roles, but only inside its own rights.
    expect((await http().post('/api/v1/admin/roles').set(as('stu')).send({ name: 'E2E_MONEY', permissions: ['billing.manage'] })).body.code).toBe('role.escalation');
    expect((await http().put(`/api/v1/admin/users/${ids.fin}/roles`).set(as('stu')).send({ roles: ['SUPER_ADMIN'] })).body.code).toBe('admin.outranked');
    expect((await http().put(`/api/v1/admin/users/${ids.adm}/roles`).set(as('stu')).send({ roles: ['STUDENT'] })).body.code).toBe('admin.outranked');
    expect((await http().post(`/api/v1/admin/users/${ids.boss}/status`).set(as('stu')).send({ status: 'SUSPENDED' })).body.code).toBe('admin.outranked');
    await user('newbie');
    expect((await http().put(`/api/v1/admin/users/${ids.newbie}/roles`).set(as('stu')).send({ roles: ['ADMIN'] })).body.code).toBe('role.escalation');
    await http().put(`/api/v1/admin/users/${ids.newbie}/roles`).set(as('stu')).send({ roles: ['E2E_HR'] }).expect(200);
    expect((await http().put(`/api/v1/admin/roles/${r.body.id}`).set(as('stu')).send({ name: 'E2E_HR', permissions: ['learning.access', 'ai.use', 'user.manage', 'role.manage', 'audit.view'] })).body.code).toBe('role.escalation');
    expect((await http().put(`/api/v1/admin/users/${ids.newbie}/roles`).set(as('stu')).send({ roles: [] })).status).toBe(400);
  });

  it('payments and audit log', async () => {
    expect((await http().get('/api/v1/admin/payments').set(as('adm'))).status).toBe(403);
    const p = await http().get('/api/v1/admin/payments').set(as('fin'));
    expect(p.status).toBe(200);
    expect(p.body.monthly).toHaveLength(6);
    expect((await http().get('/api/v1/admin/audit').set(as('fin'))).status).toBe(403);
    const a = await http().get('/api/v1/admin/audit').query({ action: 'admin.user' }).set(as('adm'));
    expect(a.body.items.some((r: { action: string; entityId: string }) => r.action === 'admin.user.suspend' && r.entityId === ids.stu)).toBe(true);
  });

  it('analytics: activity, lessons, placement, gamification', async () => {
    for (const path of ['activity', 'lessons', 'placement', 'gamification']) {
      expect((await http().get(`/api/v1/admin/analytics/${path}`).set(as('newbie'))).status).toBe(403);
      expect((await http().get(`/api/v1/admin/analytics/${path}`).set(as('adm'))).status).toBe(200);
    }
    const a = await http().get('/api/v1/admin/analytics/activity').set(as('adm'));
    expect(a.body.days).toHaveLength(30);
    const l = await http().get('/api/v1/admin/analytics/lessons').set(as('adm'));
    expect(l.body.length).toBeGreaterThan(0);
    expect(l.body[0]).toHaveProperty('completed');
    const p = await http().get('/api/v1/admin/analytics/placement').set(as('adm'));
    expect(p.body.byLevel.map((x: { level: string }) => x.level)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1']);
  });

  it('sessions: list and revoke a login', async () => {
    const list = await http().get('/api/v1/admin/sessions').set(as('adm'));
    const fin = list.body.items.find((x: { email: string }) => x.email === emails.fin);
    expect(fin).toBeTruthy();
    // ADMIN lacks billing.manage, so FINANCE outranks it; SUPER_ADMIN can revoke.
    expect((await http().post(`/api/v1/admin/sessions/${fin.familyId}/revoke`).set(as('adm'))).body.code).toBe('admin.outranked');
    await http().post(`/api/v1/admin/sessions/${fin.familyId}/revoke`).set(as('boss')).expect(204);
    expect((await http().post('/api/v1/auth/refresh').send({ refreshToken: refresh.fin })).status).toBe(401);
    const bossSession = list.body.items.find((x: { email: string }) => x.email === emails.boss);
    expect((await http().post(`/api/v1/admin/sessions/${bossSession.familyId}/revoke`).set(as('adm'))).body.code).toBe('admin.outranked');
  });

  it('content: course tree and question bank by permission', async () => {
    const c = await http().get('/api/v1/admin/content/courses').set(as('adm'));
    expect(c.status).toBe(200);
    expect(c.body.find((x: { slug: string }) => x.slug === 'a1-beginner').units.length).toBeGreaterThan(0);
    expect((await http().get('/api/v1/admin/content/courses').set(as('fin'))).status).toBe(403);
    expect((await http().post('/api/v1/admin/content/lessons/00000000-0000-4000-8000-000000000000/status').set(as('adm')).send({ status: 'DRAFT' })).status).toBe(404);
    const q = await http().get('/api/v1/admin/questions').query({ skill: 'GRAMMAR' }).set(as('adm'));
    expect(q.status).toBe(200);
    expect(q.body.items.every((x: { skill: string }) => x.skill === 'GRAMMAR')).toBe(true);
  });

  it('subscriptions: manual grant and cancel', async () => {
    expect((await http().post('/api/v1/admin/subscriptions').set(as('adm')).send({ email: emails.newbie, plan: 'PRO', months: 1 })).status).toBe(403);
    const g = await http().post('/api/v1/admin/subscriptions').set(as('fin')).send({ email: emails.newbie, plan: 'IELTS_PRO', months: 2, note: 'paid cash at centre' });
    expect(g.status).toBe(201);
    expect((await http().get('/api/v1/billing/me').set(as('newbie'))).body).toMatchObject({ plan: 'IELTS_PRO', status: 'ACTIVE' });
    const list = await http().get('/api/v1/admin/subscriptions').set(as('fin'));
    expect(list.body.items.some((x: { id: string; provider: string }) => x.id === g.body.id && x.provider === 'manual')).toBe(true);
    expect((await http().post('/api/v1/admin/subscriptions').set(as('fin')).send({ email: 'nobody@admin.e2e.test', plan: 'PRO', months: 1 })).body.code).toBe('admin.userNotFound');
    // marketing to the IELTS Pro segment reaches this learner
    const seg = { kind: 'plan', plan: 'IELTS_PRO' };
    expect((await http().post('/api/v1/admin/notifications/preview').set(as('adm')).send({ segment: seg })).body.count).toBeGreaterThanOrEqual(1);
    expect((await http().post('/api/v1/admin/notifications').set(as('adm')).send({ title: 'Mock test', body: 'New mock', link: 'https://evil.example', segment: seg })).status).toBe(400);
    expect((await http().post('/api/v1/admin/notifications').set(as('fin')).send({ title: 'Mock test', body: 'x', segment: seg })).status).toBe(403);
    await http().post('/api/v1/admin/notifications').set(as('adm')).send({ title: 'E2E mock test', body: 'A new IELTS mock is open.', link: '/ielts', segment: seg }).expect(201);
    const n = await http().get('/api/v1/notifications').set(as('newbie'));
    expect(n.body.unread).toBeGreaterThanOrEqual(1);
    expect(n.body.items[0]).toMatchObject({ title: 'E2E mock test', link: '/ielts', read: false });
    await http().post('/api/v1/notifications/read').set(as('newbie')).expect(204);
    expect((await http().get('/api/v1/notifications').set(as('newbie'))).body.unread).toBe(0);
    expect((await http().get('/api/v1/admin/notifications/history').set(as('adm'))).body[0].title).toBe('E2E mock test');

    await http().post(`/api/v1/admin/subscriptions/${g.body.id}/cancel`).set(as('fin')).expect(200);
    expect((await http().get('/api/v1/billing/me').set(as('newbie'))).body.plan).toBe('FREE');
  });

  it('system status: settings.manage only, no secrets', async () => {
    expect((await http().get('/api/v1/admin/system').set(as('adm'))).status).toBe(403);
    const s = await http().get('/api/v1/admin/system').set(as('boss'));
    expect(s.status).toBe(200);
    expect(s.body.db.ok).toBe(true);
    expect(JSON.stringify(s.body)).not.toMatch(/secret|password|postgres(ql)?:\/\//i);
  });
});
