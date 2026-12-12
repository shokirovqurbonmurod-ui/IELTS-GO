import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { listeningBand } from '@ea/shared';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type Q = { id: string; n: number; kind: 'gap' | 'mc' | 'match'; options?: { id: string; letter: string }[]; maxWords?: number };
type Part = { number: number; lines: unknown[]; groups: unknown[]; questions: Q[] };

/** Full IELTS listening tests: 4 parts / 40 questions, no answers leaked, word limits, band estimate, owner-only results. */
describe('IELTS listening mock tests (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  let other = '';
  const http = () => request(app.getHttpServer());
  const auth = (t = token) => ({ authorization: `Bearer ${t}` });
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@ielts.e2e.test' } } });

  /** The right answer for each question, read from the database. */
  async function key(parts: Part[]) {
    const ids = parts.flatMap((p) => p.questions.map((q) => q.id));
    const rows = await prisma.client.question.findMany({ where: { id: { in: ids } }, include: { options: true } });
    return new Map(rows.map((r) => [r.id, r.type === 'GAP_FILL' ? (r.data as { answers: string[] }).answers[0]! : r.options.find((o) => o.isCorrect)!.id]));
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    const r = await http().post('/api/v1/auth/register').send({ fullName: 'Mock Candidate', email: `m-${Date.now()}@ielts.e2e.test`, password: 'Passw0rd!' });
    token = r.body.tokens.accessToken;
    const o = await http().post('/api/v1/auth/register').send({ fullName: 'Other Candidate', email: `o-${Date.now()}@ielts.e2e.test`, password: 'Passw0rd!' });
    other = o.body.tokens.accessToken;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('band conversion follows the public ranges', () => {
    expect(listeningBand(40)).toBe(9);
    expect(listeningBand(39)).toBe(9);
    expect(listeningBand(30)).toBe(7);
    expect(listeningBand(29)).toBe(6.5);
    expect(listeningBand(23)).toBe(6);
    expect(listeningBand(16)).toBe(5);
    expect(listeningBand(0)).toBe(0);
  });

  it('lists the tests and serves 4 parts with 40 questions and no answers', async () => {
    expect((await http().get('/api/v1/ielts/listening')).status).toBe(401);
    const list = await http().get('/api/v1/ielts/listening').set(auth());
    expect(list.body.length).toBeGreaterThanOrEqual(2);
    expect(list.body[0]).toMatchObject({ slug: 'ielts-listening-1', parts: 4, questions: 40, attempts: 0, bestBand: null, inProgress: false });

    const s = await http().post('/api/v1/ielts/listening/ielts-listening-1/start').set(auth());
    expect(s.status).toBe(201);
    const parts = s.body.parts as Part[];
    expect(parts).toHaveLength(4);
    expect(parts.flatMap((p) => p.questions).map((q) => q.n)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
    expect(parts.every((p) => p.lines.length > 5 && p.groups.length > 0)).toBe(true);
    const raw = JSON.stringify(parts.map((p) => p.questions));
    expect(raw).not.toContain('isCorrect');
    expect(raw).not.toContain('answers');
    // Multiple choice keeps the exam's A, B, C order; matching shows the box letters.
    const q11 = parts[1]!.questions.find((q) => q.n === 11)!;
    expect(q11.options!.map((o) => o.letter)).toEqual(['A', 'B', 'C']);
    expect(parts[1]!.questions.find((q) => q.n === 16)!.options).toHaveLength(6);
    expect(parts[0]!.questions[0]!.maxWords).toBe(1);

    // Starting again resumes the same attempt.
    const again = await http().post('/api/v1/ielts/listening/ielts-listening-1/start').set(auth());
    expect(again.body.attemptId).toBe(s.body.attemptId);
    expect((await http().get('/api/v1/ielts/listening').set(auth())).body[0].inProgress).toBe(true);
    expect((await http().post('/api/v1/ielts/listening/nope/start').set(auth())).body.code).toBe('ielts.notFound');
  });

  it('grades on the server: word limit, currency signs, band, XP once, owner-only result', async () => {
    const s = await http().post('/api/v1/ielts/listening/ielts-listening-1/start').set(auth());
    const parts = s.body.parts as Part[];
    const k = await key(parts);
    const qs = parts.flatMap((p) => p.questions);
    const answers = qs.map((q) => ({ questionId: q.id, value: k.get(q.id)! }));
    // Q8 "£18" is accepted; Q4 written as two words breaks the one-word limit; Q1 left blank.
    const byN = (n: number) => qs.find((q) => q.n === n)!.id;
    answers.find((a) => a.questionId === byN(8))!.value = '£18';
    answers.find((a) => a.questionId === byN(4))!.value = 'hybrid bikes';
    answers.find((a) => a.questionId === byN(1))!.value = null as unknown as string;
    // Q3 accepts several spellings.
    answers.find((a) => a.questionId === byN(3))!.value = 'Fourteenth';

    const r = await http().post(`/api/v1/ielts/attempts/${s.body.attemptId}/submit`).set(auth()).send({ answers });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ raw: 38, total: 40, band: 8.5, xp: 40 });
    expect(r.body.parts.map((p: { correct: number }) => p.correct)).toEqual([8, 10, 10, 10]);
    const q4 = r.body.items.find((i: { n: number }) => i.n === 4);
    expect(q4).toMatchObject({ correct: false, tooLong: true, expected: 'hybrid', given: 'hybrid bikes' });
    expect(r.body.items.find((i: { n: number }) => i.n === 11).expected).toMatch(/^B — /);
    expect(r.body.transcript).toHaveLength(4);

    // Twice is refused; others cannot read it.
    expect((await http().post(`/api/v1/ielts/attempts/${s.body.attemptId}/submit`).set(auth()).send({ answers })).body.code).toBe('ielts.submitted');
    expect((await http().get(`/api/v1/ielts/attempts/${s.body.attemptId}`).set(auth(other))).status).toBe(404);
    const again = await http().get(`/api/v1/ielts/attempts/${s.body.attemptId}`).set(auth());
    expect(again.body).toMatchObject({ raw: 38, band: 8.5 });

    // A second full attempt gives no XP; the list shows the best band.
    const s2 = await http().post('/api/v1/ielts/listening/ielts-listening-1/start').set(auth());
    expect(s2.body.attemptId).not.toBe(s.body.attemptId);
    const r2 = await http().post(`/api/v1/ielts/attempts/${s2.body.attemptId}/submit`).set(auth()).send({ answers: [] });
    expect(r2.body).toMatchObject({ raw: 0, band: 0, xp: 0 });
    const list = await http().get('/api/v1/ielts/listening').set(auth());
    expect(list.body[0]).toMatchObject({ attempts: 2, bestBand: 8.5, last: { band: 0, raw: 0 } });
    const a = await prisma.client.ieltsAssessment.findUnique({ where: { attemptId: s.body.attemptId } });
    expect(Number(a!.listeningBand)).toBe(8.5);
    expect(a!.isEstimate).toBe(true);
  });

  it('rejects foreign answers, late submissions and abandoned attempts', async () => {
    const s = await http().post('/api/v1/ielts/listening/ielts-listening-2/start').set(auth());
    const foreign = '00000000-0000-4000-8000-000000000000';
    expect((await http().post(`/api/v1/ielts/attempts/${s.body.attemptId}/submit`).set(auth()).send({ answers: [{ questionId: foreign, value: 'x' }] })).body.code).toBe('ielts.mismatch');
    expect((await http().post(`/api/v1/ielts/attempts/${s.body.attemptId}/submit`).set(auth(other)).send({ answers: [] })).status).toBe(404);
    await prisma.client.examAttempt.update({ where: { id: s.body.attemptId }, data: { deadlineAt: new Date(Date.now() - 10 * 60_000) } });
    expect((await http().post(`/api/v1/ielts/attempts/${s.body.attemptId}/submit`).set(auth()).send({ answers: [] })).body.code).toBe('ielts.expired');

    const s2 = await http().post('/api/v1/ielts/listening/ielts-listening-2/start').set(auth());
    expect(s2.body.attemptId).not.toBe(s.body.attemptId);
    expect((await http().post(`/api/v1/ielts/attempts/${s2.body.attemptId}/abandon`).set(auth())).status).toBe(204);
    expect((await http().post(`/api/v1/ielts/attempts/${s2.body.attemptId}/submit`).set(auth()).send({ answers: [] })).body.code).toBe('ielts.submitted');
  });

  it('mock questions never appear in the test centre draw', async () => {
    const mock = await prisma.client.question.count({ where: { tags: { has: 'ielts-mock' } } });
    expect(mock).toBe(80);
    const served = await prisma.client.examAnswer.count({ where: { question: { tags: { has: 'ielts-mock' } }, attempt: { exam: { family: 'INTERNAL' } } } });
    expect(served).toBe(0);
  });
});
