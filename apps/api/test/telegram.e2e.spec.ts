import 'reflect-metadata';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

/**
 * Telegram bot against a local fake of the Bot API (no real network):
 * user linking by deep link, class group linking, notification forwarding, webhook secret, admin status.
 */
describe('Telegram (e2e)', () => {
  let app: INestApplication;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prisma: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let tg: any;
  let fake: Server;
  const calls: { method: string; body: Record<string, unknown> }[] = [];
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  let blocked = false;
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const sent = () => calls.filter((c) => c.method === 'sendMessage');
  let secret = '';
  const hook = (update: object, s = secret) => http().post('/api/v1/telegram/webhook').set('x-telegram-bot-api-secret-token', s).send(update);
  let uid = 1000;
  const msg = (chat: object, text: string, from = { id: 777, is_bot: false, username: 'aziz_tg', first_name: 'Aziz' }) => ({ update_id: ++uid, message: { message_id: uid, chat, from, text } });

  async function user(who: string, role?: string) {
    const email = `${who}-${Date.now()}@telegram.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email, password: 'Passw0rd!' });
    ids[who] = r.body.user.id;
    tokens[who] = r.body.tokens.accessToken;
    if (role) {
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: ids[who], roleId: rr.id } });
      tokens[who] = (await http().post('/api/v1/auth/login').send({ email, password: 'Passw0rd!' })).body.tokens.accessToken;
    }
  }
  const cleanup = async () => {
    const u = (await prisma.client.user.findMany({ where: { email: { endsWith: '@telegram.e2e.test' } }, select: { id: true } })).map((x: { id: string }) => x.id);
    await prisma.client.class.deleteMany({ where: { teacherId: { in: u } } });
    await prisma.client.user.deleteMany({ where: { id: { in: u } } });
  };

  beforeAll(async () => {
    fake = createServer((req, res) => {
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', () => {
        const method = (req.url ?? '').split('/').pop()!;
        const ok = (req.url ?? '').startsWith('/botTEST:token/');
        const body = raw ? JSON.parse(raw) : {};
        calls.push({ method, body });
        res.setHeader('content-type', 'application/json');
        if (!ok) return res.end(JSON.stringify({ ok: false, error_code: 401, description: 'Unauthorized' }));
        if (method === 'sendMessage' && blocked) return res.end(JSON.stringify({ ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' }));
        const result =
          method === 'getMe' ? { id: 1, is_bot: true, username: 'ieltsgo_test_bot' }
          : method === 'getWebhookInfo' ? { url: 'https://api.example.test/api/v1/telegram/webhook', pending_update_count: 0 }
          : method === 'sendMessage' ? { message_id: 1 }
          : true;
        res.end(JSON.stringify({ ok: true, result }));
      });
    });
    await new Promise<void>((r) => fake.listen(0, '127.0.0.1', r));
    process.env.TELEGRAM_BOT_TOKEN = 'TEST:token';
    process.env.TELEGRAM_API_BASE = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
    process.env.TELEGRAM_WEBHOOK_SECRET = 'test-webhook-secret-123';
    process.env.API_PUBLIC_URL = 'https://api.example.test';
    secret = 'test-webhook-secret-123';
    const { AppModule } = await import('../src/app.module.js');
    const { configureApp } = await import('../src/bootstrap.js');
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    const { TelegramService } = await import('../src/telegram/telegram.service.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    tg = app.get(TelegramService);
    await cleanup();
    await user('s1');
    await user('teach', 'TEACHER');
    await user('adm', 'SUPER_ADMIN');
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
    fake.close();
  });

  it('rejects webhook calls without the secret', async () => {
    const before = calls.length;
    await hook(msg({ id: 1, type: 'private' }, '/start'), 'wrong').expect(200);
    await http().post('/api/v1/telegram/webhook').send(msg({ id: 1, type: 'private' }, '/start')).expect(200);
    expect(calls.length).toBe(before);
  });

  it('links a learner with a one-time deep link and forwards notifications', async () => {
    expect((await http().get('/api/v1/telegram/me')).status).toBe(401);
    const me0 = await http().get('/api/v1/telegram/me').set(as('s1')).expect(200);
    expect(me0.body).toMatchObject({ configured: true, botUsername: 'ieltsgo_test_bot', linked: null });
    const code = await http().post('/api/v1/telegram/link').set(as('s1'));
    expect(code.status).toBe(201);
    expect(code.body.url).toBe(`https://t.me/ieltsgo_test_bot?start=${code.body.code}`);
    expect(JSON.stringify(code.body)).not.toContain('TEST:token');

    await hook(msg({ id: 777, type: 'private' }, '/start not-a-real-code')).expect(200);
    expect(String(sent().at(-1)!.body.text)).toContain('expired');
    await hook(msg({ id: 777, type: 'private' }, `/start ${code.body.code}`)).expect(200);
    expect(String(sent().at(-1)!.body.text)).toContain('connected');
    const me = await http().get('/api/v1/telegram/me').set(as('s1'));
    expect(me.body.linked).toMatchObject({ username: 'aziz_tg', firstName: 'Aziz', notify: true });
    // Codes are single-use.
    await hook(msg({ id: 999, type: 'private' }, `/start ${code.body.code}`)).expect(200);
    expect(await prisma.client.telegramLink.count({ where: { chatId: 999n } })).toBe(0);

    // A notification created before linking is not sent; a new one is.
    await prisma.client.notification.create({ data: { userId: ids.s1, type: 'SYSTEM', title: 'Old', body: 'old', createdAt: new Date(Date.now() - 3600_000) } });
    await prisma.client.notification.create({ data: { userId: ids.s1, type: 'ASSIGNMENT', title: 'New <homework>', body: 'Read & write', link: '/groups' } });
    const n = sent().length;
    await tg.flush();
    const mine = sent().slice(n).filter((c) => c.body.chat_id === '777');
    expect(mine).toHaveLength(1);
    expect(mine[0]!.body.text).toContain('New &lt;homework&gt;');
    expect(mine[0]!.body.text).toContain('Read &amp; write');
    expect(mine[0]!.body.parse_mode).toBe('HTML');
    await tg.flush();
    expect(sent().slice(n).filter((c) => c.body.chat_id === '777')).toHaveLength(1);

    // Pause, then blocked bot turns notifications off.
    await http().patch('/api/v1/telegram/me').set(as('s1')).send({ notify: false }).expect(200);
    await prisma.client.notification.create({ data: { userId: ids.s1, type: 'SYSTEM', title: 'Muted', body: 'x' } });
    const n2 = sent().length;
    await tg.flush();
    expect(sent().length).toBe(n2);
    await http().patch('/api/v1/telegram/me').set(as('s1')).send({ notify: true }).expect(200);
    blocked = true;
    await prisma.client.notification.create({ data: { userId: ids.s1, type: 'SYSTEM', title: 'Blocked', body: 'x' } });
    await tg.flush();
    blocked = false;
    expect((await http().get('/api/v1/telegram/me').set(as('s1'))).body.linked.notify).toBe(false);
  });

  it('links a class to a Telegram group and posts homework there', async () => {
    const c = await http().post('/api/v1/mentor/classes').set(as('teach')).send({ name: 'TG group B1' });
    const classId = c.body.id;
    expect((await http().get(`/api/v1/mentor/classes/${classId}/telegram`).set(as('s1'))).status).toBe(403);
    const st = await http().get(`/api/v1/mentor/classes/${classId}/telegram`).set(as('teach')).expect(200);
    expect(st.body).toMatchObject({ configured: true, group: null });
    const code = await http().post(`/api/v1/mentor/classes/${classId}/telegram/code`).set(as('teach')).expect(201);
    expect(code.body.command).toBe(`/link ${code.body.code}`);
    // A user code does not link a group and vice versa.
    await hook(msg({ id: -100500, type: 'supergroup', title: 'B1 evening' }, `/link@ieltsgo_test_bot ${code.body.code}`)).expect(200);
    const st2 = await http().get(`/api/v1/mentor/classes/${classId}/telegram`).set(as('teach'));
    expect(st2.body.group).toMatchObject({ title: 'B1 evening' });

    const n = sent().length;
    await http().post(`/api/v1/mentor/classes/${classId}/assignments`).set(as('teach')).send({ type: 'text', title: 'Essay about cities', description: 'Write 250 words' }).expect(201);
    await new Promise((r) => setTimeout(r, 300));
    const post = sent().slice(n).find((x) => x.body.chat_id === '-100500');
    expect(String(post?.body.text)).toContain('Essay about cities');

    await http().post(`/api/v1/mentor/classes/${classId}/telegram/announce`).set(as('teach')).send({ text: 'Lesson moved to 19:00' }).expect(200);
    expect(String(sent().at(-1)!.body.text)).toContain('Lesson moved to 19:00');
    expect((await http().post(`/api/v1/mentor/classes/${classId}/telegram/announce`).set(as('teach')).send({ text: '' })).status).toBe(400);

    // Bot removed from the group → link dropped.
    await hook({ update_id: ++uid, my_chat_member: { chat: { id: -100500, type: 'supergroup' }, new_chat_member: { status: 'kicked' } } }).expect(200);
    expect((await http().get(`/api/v1/mentor/classes/${classId}/telegram`).set(as('teach'))).body.group).toBeNull();
    expect((await http().post(`/api/v1/mentor/classes/${classId}/telegram/announce`).set(as('teach')).send({ text: 'hi' })).body.code).toBe('telegram.noGroup');
  });

  it('admin sees the bot status and can set the webhook', async () => {
    expect((await http().get('/api/v1/admin/telegram').set(as('teach'))).status).toBe(403);
    const s = await http().get('/api/v1/admin/telegram').set(as('adm')).expect(200);
    expect(s.body).toMatchObject({ configured: true, botUsername: 'ieltsgo_test_bot', expectedWebhook: 'https://api.example.test/api/v1/telegram/webhook' });
    expect(s.body.linkedUsers).toBeGreaterThan(0);
    await http().post('/api/v1/admin/telegram/webhook').set(as('adm')).expect(200);
    const set = calls.filter((c) => c.method === 'setWebhook').at(-1)!;
    expect(set.body).toMatchObject({ url: 'https://api.example.test/api/v1/telegram/webhook', secret_token: secret });
    expect(JSON.stringify(s.body)).not.toContain('TEST:token');
  });

  it('unlinking removes the account link', async () => {
    await http().delete('/api/v1/telegram/me').set(as('s1')).expect(200);
    expect((await http().get('/api/v1/telegram/me').set(as('s1'))).body.linked).toBeNull();
  });
});
