import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Test merchant credentials (only for this test process).
process.env.PAYME_MERCHANT_ID = 'test-merchant';
process.env.PAYME_KEY = 'test-payme-key';
process.env.CLICK_SERVICE_ID = '1001';
process.env.CLICK_MERCHANT_ID = '2002';
process.env.CLICK_SECRET_KEY = 'test-click-secret';

const PAYME_AUTH = `Basic ${Buffer.from('Paycom:test-payme-key').toString('base64')}`;
const md5 = (s: string) => createHash('md5').update(s).digest('hex');

/** Subscriptions, trial, promo codes and the Payme / Click merchant protocols. */
describe('Billing (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const cleanup = async () => {
    const users = await prisma.client.user.findMany({ where: { email: { endsWith: '@billing.e2e.test' } }, select: { id: true } });
    const ids = users.map((u) => u.id);
    await prisma.client.payment.deleteMany({ where: { userId: { in: ids } } });
    await prisma.client.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.client.promoCode.deleteMany({ where: { code: { startsWith: 'E2E' } } });
  };
  const rpc = (method: string, params: object, auth = PAYME_AUTH) =>
    http().post('/api/v1/billing/payme').set('authorization', auth).send({ jsonrpc: '2.0', id: 1, method, params });

  async function register(who: string) {
    const r = await http().post('/api/v1/auth/register').send({ fullName: `Buyer ${who}`, email: `${who}-${Date.now()}@billing.e2e.test`, password: 'Passw0rd!' });
    tokens[who] = r.body.tokens.accessToken;
    return r.body.user.id as string;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await register('ali');
    await register('vali');
    const bossId = await register('boss');
    const role = await prisma.client.role.findUniqueOrThrow({ where: { name: 'SUPER_ADMIN' } });
    await prisma.client.userRole.create({ data: { userId: bossId, roleId: role.id } });
    const login = await http().post('/api/v1/auth/login').send({ email: (await prisma.client.user.findUniqueOrThrow({ where: { id: bossId } })).email, password: 'Passw0rd!' });
    tokens.boss = login.body.tokens.accessToken;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('free plan, 7-day Pro trial once', async () => {
    const me = await http().get('/api/v1/billing/me').set(as('ali'));
    expect(me.body).toMatchObject({ plan: 'FREE', status: 'FREE', trialAvailable: true, providers: { payme: true, click: true } });
    const t = await http().post('/api/v1/billing/trial').set(as('ali'));
    expect(t.status).toBe(200);
    expect(t.body.plan).toBe('PRO');
    expect((await http().post('/api/v1/billing/trial').set(as('ali'))).body.code).toBe('billing.trialUsed');
    const me2 = await http().get('/api/v1/billing/me').set(as('ali'));
    expect(me2.body).toMatchObject({ plan: 'PRO', status: 'TRIALING', trialAvailable: false });
  });

  it('promo codes: only billing managers create them; quote applies the discount', async () => {
    expect((await http().post('/api/v1/admin/promo-codes').set(as('ali')).send({ code: 'E2E20', percentOff: 20 })).status).toBe(403);
    const c = await http().post('/api/v1/admin/promo-codes').set(as('boss')).send({ code: 'e2e20', percentOff: 20, maxUses: 5 });
    expect(c.status).toBe(201);
    expect((await http().post('/api/v1/admin/promo-codes').set(as('boss')).send({ code: 'E2E20', percentOff: 10 })).body.code).toBe('promo.exists');
    const q = await http().post('/api/v1/billing/promo/quote').set(as('ali')).send({ plan: 'PRO', months: 1, promoCode: 'e2e20' });
    expect(q.body).toEqual({ percentOff: 20, amountUzs: 119_000, fullAmountUzs: 149_000 });
    expect((await http().post('/api/v1/billing/promo/quote').set(as('ali')).send({ plan: 'PRO', months: 1, promoCode: 'NOPE1' })).body.code).toBe('promo.invalid');
  });

  it('Payme: check → create → perform grants Pro; idempotent; no cancel after perform', async () => {
    const order = await http().post('/api/v1/billing/orders').set(as('ali')).send({ plan: 'PRO', months: 1, provider: 'payme', promoCode: 'E2E20' });
    expect(order.status).toBe(201);
    expect(order.body.amountUzs).toBe(119_000);
    expect(order.body.url).toMatch(/^https:\/\/checkout\.paycom\.uz\//);
    const decoded = Buffer.from(order.body.url.split('/').pop(), 'base64').toString();
    expect(decoded).toContain(`ac.order_id=${order.body.orderId}`);
    expect(decoded).toContain('a=11900000');
    const account = { order_id: order.body.orderId };

    expect((await rpc('CheckPerformTransaction', { amount: 11900000, account }, 'Basic bad')).body.error.code).toBe(-32504);
    expect((await rpc('CheckPerformTransaction', { amount: 100, account })).body.error.code).toBe(-31001);
    expect((await rpc('CheckPerformTransaction', { amount: 11900000, account: { order_id: '00000000-0000-0000-0000-000000000000' } })).body.error.code).toBe(-31050);
    expect((await rpc('CheckPerformTransaction', { amount: 11900000, account })).body.result).toEqual({ allow: true });

    const created = await rpc('CreateTransaction', { id: 'pm-e2e-1', time: Date.now(), amount: 11900000, account });
    expect(created.body.result).toMatchObject({ state: 1, transaction: order.body.orderId });
    expect((await rpc('CreateTransaction', { id: 'pm-e2e-1', time: Date.now(), amount: 11900000, account })).body.result.state).toBe(1);
    expect((await rpc('CreateTransaction', { id: 'pm-e2e-2', time: Date.now(), amount: 11900000, account })).body.error.code).toBe(-31051);

    const performed = await rpc('PerformTransaction', { id: 'pm-e2e-1' });
    expect(performed.body.result.state).toBe(2);
    expect((await rpc('PerformTransaction', { id: 'pm-e2e-1' })).body.result.perform_time).toBe(performed.body.result.perform_time);
    expect((await rpc('CancelTransaction', { id: 'pm-e2e-1', reason: 5 })).body.error.code).toBe(-31007);
    expect((await rpc('CheckTransaction', { id: 'pm-e2e-1' })).body.result).toMatchObject({ state: 2, transaction: order.body.orderId });
    expect((await rpc('PerformTransaction', { id: 'missing' })).body.error.code).toBe(-31003);
    const st = await rpc('GetStatement', { from: Date.now() - 60_000, to: Date.now() + 60_000 });
    expect(st.body.result.transactions.some((t: { id: string }) => t.id === 'pm-e2e-1')).toBe(true);
    expect((await rpc('Nope', {})).body.error.code).toBe(-32601);

    const me = await http().get('/api/v1/billing/me').set(as('ali'));
    expect(me.body).toMatchObject({ plan: 'PRO', status: 'ACTIVE' });
    const days = (new Date(me.body.periodEnd).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(27);
    expect(days).toBeLessThan(32);
    expect(me.body.payments[0]).toMatchObject({ status: 'SUCCEEDED', amountUzs: 119_000, planKey: 'PRO' });
    expect((await http().get(`/api/v1/billing/orders/${order.body.orderId}`).set(as('ali'))).body.status).toBe('SUCCEEDED');
    expect((await http().get(`/api/v1/billing/orders/${order.body.orderId}`).set(as('vali'))).status).toBe(404);
    // the promo code is now used by this learner
    expect((await http().post('/api/v1/billing/promo/quote').set(as('ali')).send({ plan: 'PRO', months: 1, promoCode: 'E2E20' })).body.code).toBe('promo.used');
    // buying the same plan again extends the period
    const again = await http().post('/api/v1/billing/orders').set(as('ali')).send({ plan: 'PRO', months: 1, provider: 'payme' });
    const acc2 = { order_id: again.body.orderId };
    await rpc('CreateTransaction', { id: 'pm-e2e-3', time: Date.now(), amount: 14900000, account: acc2 });
    await rpc('PerformTransaction', { id: 'pm-e2e-3' });
    const me2 = await http().get('/api/v1/billing/me').set(as('ali'));
    expect((new Date(me2.body.periodEnd).getTime() - Date.now()) / 86_400_000).toBeGreaterThan(56);
  });

  it('Payme: an unperformed transaction can be cancelled', async () => {
    const order = await http().post('/api/v1/billing/orders').set(as('vali')).send({ plan: 'BASIC', months: 1, provider: 'payme' });
    const account = { order_id: order.body.orderId };
    await rpc('CreateTransaction', { id: 'pm-e2e-4', time: Date.now(), amount: 7900000, account });
    const c = await rpc('CancelTransaction', { id: 'pm-e2e-4', reason: 3 });
    expect(c.body.result.state).toBe(-1);
    expect((await rpc('PerformTransaction', { id: 'pm-e2e-4' })).body.error.code).toBe(-31008);
    expect((await http().get('/api/v1/billing/me').set(as('vali'))).body.plan).toBe('FREE');
  });

  it('Click: prepare → complete grants Basic for 3 months; signatures and amounts are checked', async () => {
    const order = await http().post('/api/v1/billing/orders').set(as('vali')).send({ plan: 'BASIC', months: 3, provider: 'click' });
    expect(order.body.amountUzs).toBe(213_000);
    expect(order.body.url).toContain('service_id=1001');
    const base = { click_trans_id: '9001', service_id: '1001', click_paydoc_id: '1', merchant_trans_id: order.body.orderId, amount: '213000.00', error: '0', error_note: 'Success', sign_time: '2026-12-12 10:00:00' };
    const sign = (b: Record<string, string>, action: 0 | 1) =>
      md5(`${b.click_trans_id}${b.service_id}test-click-secret${b.merchant_trans_id}${action === 1 ? b.merchant_prepare_id : ''}${b.amount}${action}${b.sign_time}`);

    const bad = await http().post('/api/v1/billing/click/prepare').type('form').send({ ...base, action: '0', sign_string: 'x' });
    expect(bad.body.error).toBe(-1);
    const wrongAmount = { ...base, amount: '1000.00', action: '0' };
    expect((await http().post('/api/v1/billing/click/prepare').type('form').send({ ...wrongAmount, sign_string: sign(wrongAmount, 0) })).body.error).toBe(-2);

    const prep = await http().post('/api/v1/billing/click/prepare').type('form').send({ ...base, action: '0', sign_string: sign(base, 0) });
    expect(prep.body.error).toBe(0);
    const prepareId = String(prep.body.merchant_prepare_id);

    const comp = { ...base, action: '1', merchant_prepare_id: prepareId };
    const done = await http().post('/api/v1/billing/click/complete').type('form').send({ ...comp, sign_string: sign(comp, 1) });
    expect(done.body.error).toBe(0);
    const twice = await http().post('/api/v1/billing/click/complete').type('form').send({ ...comp, sign_string: sign(comp, 1) });
    expect(twice.body.error).toBe(-4);
    const me = await http().get('/api/v1/billing/me').set(as('vali'));
    expect(me.body).toMatchObject({ plan: 'BASIC', status: 'ACTIVE' });
    expect((new Date(me.body.periodEnd).getTime() - Date.now()) / 86_400_000).toBeGreaterThan(88);
  });

  it('Click: a failed payment on Click’s side cancels the order', async () => {
    const order = await http().post('/api/v1/billing/orders').set(as('vali')).send({ plan: 'PRO', months: 1, provider: 'click' });
    const base = { click_trans_id: '9002', service_id: '1001', click_paydoc_id: '2', merchant_trans_id: order.body.orderId, amount: '149000', error: '0', error_note: '', sign_time: '2026-12-12 10:05:00' };
    const sign = (b: Record<string, string>, action: 0 | 1) =>
      md5(`${b.click_trans_id}${b.service_id}test-click-secret${b.merchant_trans_id}${action === 1 ? b.merchant_prepare_id : ''}${b.amount}${action}${b.sign_time}`);
    const prep = await http().post('/api/v1/billing/click/prepare').type('form').send({ ...base, action: '0', sign_string: sign(base, 0) });
    const comp = { ...base, action: '1', merchant_prepare_id: String(prep.body.merchant_prepare_id), error: '-5017' };
    const r = await http().post('/api/v1/billing/click/complete').type('form').send({ ...comp, sign_string: sign(comp, 1) });
    expect(r.body.error).toBe(-9);
    expect((await http().get(`/api/v1/billing/orders/${order.body.orderId}`).set(as('vali'))).body.status).toBe('FAILED');
  });

  it('paywall: with a provider live, Free gets unit 1 only; a trial opens the rest', async () => {
    await register('free');
    const a1 = async () => (await http().get('/api/v1/learning/path').set(as('free'))).body.courses.find((c: { slug: string }) => c.slug === 'a1-beginner');
    const before = await a1();
    expect(before.units[0].requiresPlan).toBe(false);
    expect(before.units[1].requiresPlan).toBe(true);
    expect(before.units[1].lessons.every((l: { locked: boolean }) => l.locked)).toBe(true);
    const locked = await http().get(`/api/v1/lessons/${before.units[1].lessons[0].id}`).set(as('free'));
    expect(locked.status).toBe(403);
    expect(locked.body.code).toBe('lesson.requiresPlan');
    await http().post('/api/v1/billing/trial').set(as('free')).expect(200);
    const after = await a1();
    expect(after.units[1].requiresPlan).toBe(false);
  });
});
