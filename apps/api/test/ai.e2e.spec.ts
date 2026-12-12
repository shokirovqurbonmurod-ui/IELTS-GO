import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AiClient } from '../src/ai/ai-client.js';

/** AI teacher + Speaking studio. Claude is replaced by a fake: no key, no network. */
describe('AI teacher and speaking studio (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  let userId = '';
  const http = () => request(app.getHttpServer());
  const auth = () => ({ authorization: `Bearer ${token}` });
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@ai.e2e.test' } } });
  const fake = {
    available: true,
    model: 'claude-opus-5-5',
    chat: vi.fn(async () => ({ ok: true as const, value: 'Great question! **Present simple**: I work.', inputTokens: 1200, outputTokens: 80, model: 'claude-opus-5-5' })),
    structured: vi.fn(async () => ({
      ok: true as const,
      value: {
        summary: 'Yaxshi javob.',
        band: 6.3,
        cefr: 'B1',
        criteria: [
          { key: 'fluency', score: 6.2, comment: 'ok' },
          { key: 'vocabulary', score: 5.5, comment: 'ok' },
          { key: 'grammar', score: 6, comment: 'ok' },
          { key: 'coherence', score: 12, comment: 'too high, clamped' },
        ],
        corrections: [{ original: 'I am live', corrected: 'I live', why: 'present simple' }],
        vocabulary: [{ basic: 'good', better: 'pleasant', example: 'a pleasant flat' }],
        improved: 'I live in a flat in Tashkent.',
      },
      inputTokens: 900,
      outputTokens: 400,
      model: 'claude-opus-5-5',
    })),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(AiClient).useValue(fake).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    const r = await http().post('/api/v1/auth/register').send({ fullName: 'Ai Learner', email: `ai-${Date.now()}@ai.e2e.test`, password: 'Passw0rd!' });
    token = r.body.tokens.accessToken;
    userId = r.body.user.id;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  let convId = '';

  it('status, start, send: reply saved, usage counted, history sent back', async () => {
    expect((await http().get('/api/v1/ai/status')).status).toBe(401);
    const s = await http().get('/api/v1/ai/status').set(auth());
    expect(s.body).toMatchObject({ available: true, used: 0 });
    expect(s.body.limit).toBe(10); // Free plan, as on the pricing page
    expect((await http().post('/api/v1/ai/conversations').set(auth()).send({ agent: 'NOPE' })).status).toBe(400);
    const c = await http().post('/api/v1/ai/conversations').set(auth()).send({ agent: 'GRAMMAR_TEACHER' });
    expect(c.status).toBe(201);
    convId = c.body.id;
    const m = await http().post(`/api/v1/ai/conversations/${convId}/messages`).set(auth()).send({ content: 'When do I use present simple?' });
    expect(m.status).toBe(200);
    expect(m.body.message).toMatchObject({ role: 'ASSISTANT', content: expect.stringContaining('Present simple') });
    expect(m.body.status.used).toBe(1);
    await http().post(`/api/v1/ai/conversations/${convId}/messages`).set(auth()).send({ content: 'Thanks! And present continuous?' }).expect(200);
    const [system, turns] = fake.chat.mock.calls.at(-1) as unknown as [string, { role: string; content: string }[]];
    expect(system).toContain('grammar teacher');
    expect(system).toContain('Uzbek');
    expect(system).toContain('estimate');
    expect(turns.map((t) => t.role)).toEqual(['user', 'assistant', 'user']);
    const v = await http().get(`/api/v1/ai/conversations/${convId}`).set(auth());
    expect(v.body.items).toHaveLength(4);
    expect(v.body.title).toBe('When do I use present simple?');
    const usage = await prisma.client.aiUsage.findFirstOrThrow({ where: { userId } });
    expect(usage.messages).toBe(2);
    expect(usage.tokens).toBe(2560);
    expect(Number(usage.costMicroUsd)).toBe(2 * (1200 * 4 + 80 * 20));
    expect((await http().get('/api/v1/ai/conversations').set(auth())).body[0]).toMatchObject({ id: convId, messages: 4 });
    expect((await http().post(`/api/v1/ai/conversations/${convId}/messages`).set(auth()).send({ content: '   ' })).status).toBe(400);
  });

  it('failures refund the message; daily limit; unavailable', async () => {
    fake.chat.mockResolvedValueOnce({ ok: false, reason: 'failed' } as never);
    const f = await http().post(`/api/v1/ai/conversations/${convId}/messages`).set(auth()).send({ content: 'Hello?' });
    expect(f.body.code).toBe('ai.failed');
    expect((await http().get('/api/v1/ai/status').set(auth())).body.used).toBe(2);
    expect((await http().get(`/api/v1/ai/conversations/${convId}`).set(auth())).body.items).toHaveLength(4);

    const st = (await http().get('/api/v1/ai/status').set(auth())).body;
    await prisma.client.aiUsage.updateMany({ where: { userId }, data: { messages: st.limit } });
    const l = await http().post(`/api/v1/ai/conversations/${convId}/messages`).set(auth()).send({ content: 'One more' });
    expect(l.status).toBe(429);
    expect(l.body.code).toBe('ai.limit');
    // A free trial raises the allowance to the Pro limit.
    await http().post('/api/v1/billing/trial').set(auth()).expect(200);
    expect((await http().get('/api/v1/ai/status').set(auth())).body.limit).toBe(100);
    await prisma.client.aiUsage.updateMany({ where: { userId }, data: { messages: 2 } });

    fake.available = false;
    expect((await http().get('/api/v1/ai/status').set(auth())).body.available).toBe(false);
    expect((await http().post(`/api/v1/ai/conversations/${convId}/messages`).set(auth()).send({ content: 'Hi' })).body.code).toBe('ai.unavailable');
    fake.available = true;
  });

  it("another learner's conversation is invisible; delete", async () => {
    const r = await http().post('/api/v1/auth/register').send({ fullName: 'Other', email: `o-${Date.now()}@ai.e2e.test`, password: 'Passw0rd!' });
    const other = { authorization: `Bearer ${r.body.tokens.accessToken}` };
    expect((await http().get(`/api/v1/ai/conversations/${convId}`).set(other)).status).toBe(404);
    expect((await http().post(`/api/v1/ai/conversations/${convId}/messages`).set(other).send({ content: 'hi' })).status).toBe(404);
    expect((await http().delete(`/api/v1/ai/conversations/${convId}`).set(auth())).status).toBe(200);
    expect((await http().get(`/api/v1/ai/conversations/${convId}`).set(auth())).status).toBe(404);
  });

  it('speaking: tasks, metrics, AI feedback clamped, XP once per day, notes', async () => {
    const tasks = await http().get('/api/v1/speaking/tasks').set(auth());
    expect(tasks.body.length).toBeGreaterThanOrEqual(15);
    const p2 = (await http().get('/api/v1/speaking/tasks?part=2').set(auth())).body;
    expect(p2.every((t: { ieltsPart: number }) => t.ieltsPart === 2)).toBe(true);
    expect(p2[0].cueCard.length).toBe(4);
    const t = (await http().get('/api/v1/speaking/tasks?part=1').set(auth())).body[0];

    const bad = await http().post(`/api/v1/speaking/tasks/${t.id}/attempts`).set(auth()).send({ transcript: 'hi', durationSec: 1 });
    expect(bad.body.issues[0].message).toBe('speaking.tooShort');

    const transcript = 'I am live in a flat in Tashkent um it is quite small but very cosy and I really like my neighbourhood because it is quiet';
    const a = await http().post(`/api/v1/speaking/tasks/${t.id}/attempts`).set(auth()).send({ transcript, durationSec: 30 });
    expect(a.status).toBe(200);
    expect(a.body.metrics).toMatchObject({ words: 26, wpm: 52, fillers: 1 });
    expect(a.body.feedback).toMatchObject({ band: 6.5, cefr: 'B1', summary: 'Yaxshi javob.' });
    expect(a.body.feedback.criteria.map((c: { score: number }) => c.score)).toEqual([6, 5.5, 6, 9]);
    expect(a.body.xp).toBe(10);
    const [sys, user] = fake.structured.mock.calls.at(-1) as unknown as [string, string];
    expect(sys).toContain('cannot hear the audio');
    expect(user).toContain('IELTS Speaking Part 1');
    expect(user).toContain(transcript);

    const b = await http().post(`/api/v1/speaking/tasks/${t.id}/attempts`).set(auth()).send({ transcript, durationSec: 30, feedback: false });
    expect(b.body).toMatchObject({ xp: 0, feedback: null, feedbackNote: 'skipped' });
    fake.available = false;
    const c = await http().post(`/api/v1/speaking/tasks/${t.id}/attempts`).set(auth()).send({ transcript, durationSec: 30 });
    expect(c.body).toMatchObject({ feedback: null, feedbackNote: 'unavailable' });
    fake.available = true;

    const h = await http().get(`/api/v1/speaking/attempts?task=${t.id}`).set(auth());
    expect(h.body).toHaveLength(3);
    expect(h.body[2].feedback.band).toBe(6.5);
    const after = (await http().get('/api/v1/speaking/tasks?part=1').set(auth())).body.find((x: { id: string }) => x.id === t.id);
    expect(after).toMatchObject({ attempts: 3, best: 6.5 });
    expect(await prisma.client.xpEvent.count({ where: { userId, reason: 'SPEAKING_COMPLETED' } })).toBe(1);
  });
});
