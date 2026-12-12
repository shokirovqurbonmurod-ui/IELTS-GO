import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { BillingService } from '../src/billing/billing.service.js';

/** IELTS GO course books generated from the published course. */
describe('Course books (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@cbooks.e2e.test' } } });
  async function user(who: string, role?: string) {
    const email = `${who}-${Date.now()}@cbooks.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email, password: 'Passw0rd!' });
    ids[who] = r.body.user.id;
    tokens[who] = r.body.tokens.accessToken;
    if (role) {
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: ids[who]!, roleId: rr.id } });
      tokens[who] = (await http().post('/api/v1/auth/login').send({ email, password: 'Passw0rd!' })).body.tokens.accessToken;
    }
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await user('s');
    await user('t', 'TEACHER');
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    await cleanup();
    await app.close();
  });

  it('lists a book per course on every shelf; rejects unknown shelves', async () => {
    expect((await http().get('/api/v1/course-books?shelf=student-books')).status).toBe(401);
    const r = await http().get('/api/v1/course-books?shelf=student-books').set(as('s'));
    expect(r.status).toBe(200);
    const a1 = r.body.find((b: { course: string }) => b.course === 'a1-beginner');
    expect(a1).toMatchObject({ level: 'A1', units: 6, openUnits: 6 });
    expect(a1.words).toBeGreaterThanOrEqual(40);
    expect(r.body.some((b: { course: string }) => b.course === 'a2-elementary')).toBe(true);
    const ans = await http().get('/api/v1/course-books?shelf=workbook-answers').set(as('s'));
    expect(ans.body.find((b: { course: string }) => b.course === 'a1-beginner').openUnits).toBe(0);
    expect((await http().get('/api/v1/course-books?shelf=nope').set(as('s'))).body.code).toBe('book.shelf');
  });

  it("student's book: lessons with blocks and exercises, no answers", async () => {
    const r = await http().get('/api/v1/course-books/a1-beginner/student-books').set(as('s'));
    expect(r.status).toBe(200);
    const u1 = r.body.units[0];
    expect(u1.locked).toBeNull();
    const lesson = u1.sections[0];
    expect(lesson.type).toBe('lesson');
    expect(lesson.blocks.length).toBeGreaterThan(0);
    expect(lesson.exercises[0].questions[0]).toMatchObject({ n: 1 });
    expect(JSON.stringify(r.body)).not.toMatch(/isCorrect|"answers"/);
    expect((await http().get('/api/v1/course-books/nope/student-books').set(as('s'))).body.code).toBe('book.notFound');
  });

  it('workbook: translation, sentences from examples, unit review', async () => {
    const r = await http().get('/api/v1/course-books/a1-beginner/workbooks').set(as('s'));
    const s = r.body.units[0].sections;
    expect(s[0].type).toBe('translate');
    expect(s[0].words[0]).toMatchObject({ n: 1 });
    expect(s[0].words[0].en).toBeUndefined();
    expect(s[1].exercise.questions[0].prompt).toContain('________');
    expect(s.length).toBeGreaterThanOrEqual(3);
  });

  it('answer keys open after the unit is passed; teachers see all', async () => {
    const locked = await http().get('/api/v1/course-books/a1-beginner/workbook-answers').set(as('s'));
    expect(locked.body.units.every((u: { locked: string; sections: unknown[] }) => u.locked === 'progress' && u.sections.length === 0)).toBe(true);
    // pass unit 1
    const unit = await prisma.client.unit.findFirstOrThrow({ where: { number: 1, course: { slug: 'a1-beginner' } }, include: { lessons: true } });
    await prisma.client.lessonProgress.createMany({ data: unit.lessons.map((l) => ({ userId: ids.s!, lessonId: l.id, completedAt: new Date(), progressPercent: 100, score: 100 })) });
    const open = await http().get('/api/v1/course-books/a1-beginner/workbook-answers').set(as('s'));
    expect(open.body.units[0].locked).toBeNull();
    expect(open.body.units[1].locked).toBe('progress');
    const groups = open.body.units[0].sections[0].groups;
    const wb = await http().get('/api/v1/course-books/a1-beginner/workbooks').set(as('s'));
    expect(groups[0].answers).toHaveLength(wb.body.units[0].sections[0].words.length);
    expect(groups[0].answers[0].answer).toMatch(/\w/);
    const t = await http().get('/api/v1/course-books/a1-beginner/student-book-answers').set(as('t'));
    expect(t.body.units.every((u: { locked: string | null }) => u.locked === null)).toBe(true);
  });

  it('paywall: Free learners see unit 1 only', async () => {
    vi.spyOn(app.get(BillingService), 'paywallActive').mockReturnValue(true);
    const r = await http().get('/api/v1/course-books/a1-beginner/student-books').set(as('s'));
    expect(r.body.units[0].locked).toBeNull();
    expect(r.body.units[1]).toMatchObject({ locked: 'plan', sections: [] });
    vi.restoreAllMocks();
  });
});
