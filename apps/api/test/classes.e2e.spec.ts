import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Mentor panel: groups, join codes, attendance, homework, grading; learner side. */
describe('Classes / mentor (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const cleanup = async () => {
    const users = await prisma.client.user.findMany({ where: { email: { endsWith: '@classes.e2e.test' } }, select: { id: true } });
    const uid = users.map((u) => u.id);
    await prisma.client.assignment.deleteMany({ where: { createdById: { in: uid } } });
    await prisma.client.class.deleteMany({ where: { teacherId: { in: uid } } });
    await prisma.client.user.deleteMany({ where: { id: { in: uid } } });
  };
  async function user(who: string, role?: string) {
    const email = `${who}-${Date.now()}@classes.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email, password: 'Passw0rd!' });
    ids[who] = r.body.user.id;
    tokens[who] = r.body.tokens.accessToken;
    if (role) {
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: ids[who]!, roleId: rr.id } });
      tokens[who] = (await http().post('/api/v1/auth/login').send({ email, password: 'Passw0rd!' })).body.tokens.accessToken;
    }
  }
  let classId = '';
  let code = '';
  let textId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await user('teach', 'TEACHER');
    await user('other', 'MENTOR');
    await user('s1');
    await user('s2');
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('creates a group; meeting links must be Zoom/Meet/Teams over https', async () => {
    const base = { name: 'IELTS 6.5 — kechki', level: 'B1', scheduleDays: [1, 3, 5], scheduleTime: '18:30', durationMin: 90 };
    expect((await http().post('/api/v1/mentor/classes').set(as('s1')).send(base)).status).toBe(403);
    expect((await http().post('/api/v1/mentor/classes').set(as('teach')).send({ ...base, meetingUrl: 'http://zoom.us/j/1' })).body.issues[0].message).toBe('class.meetingUrl');
    expect((await http().post('/api/v1/mentor/classes').set(as('teach')).send({ ...base, meetingUrl: 'https://evil.example/zoom.us' })).status).toBe(400);
    expect((await http().post('/api/v1/mentor/classes').set(as('teach')).send({ ...base, scheduleTime: '25:00' })).status).toBe(400);
    const r = await http().post('/api/v1/mentor/classes').set(as('teach')).send({ ...base, meetingUrl: 'https://us02web.zoom.us/j/123456' });
    expect(r.status).toBe(201);
    expect(r.body.joinCode).toMatch(/^[A-Z2-9]{6}$/);
    classId = r.body.id;
    code = r.body.joinCode;
  });

  it('learners join with the code; other mentors cannot see the group', async () => {
    expect((await http().post('/api/v1/classes/join').set(as('s1')).send({ code: 'ZZZZZZ' })).body.code).toBe('class.badCode');
    await http().post('/api/v1/classes/join').set(as('s1')).send({ code: code.toLowerCase() }).expect(200);
    await http().post('/api/v1/classes/join').set(as('s2')).send({ code }).expect(200);
    expect((await http().post('/api/v1/classes/join').set(as('teach')).send({ code })).body.code).toBe('class.ownClass');
    const list = await http().get('/api/v1/mentor/classes').set(as('teach'));
    expect(list.body[0]).toMatchObject({ id: classId, memberCount: 2, scheduleDays: [1, 3, 5], scheduleTime: '18:30' });
    expect((await http().get(`/api/v1/mentor/classes/${classId}`).set(as('other'))).body.code).toBe('class.notYours');
    const mine = await http().get('/api/v1/classes/mine').set(as('s1'));
    expect(mine.body[0]).toMatchObject({ name: 'IELTS 6.5 — kechki', meetingUrl: 'https://us02web.zoom.us/j/123456', teacher: 'User teach' });
  });

  it('attendance: members only, no future dates, percentages', async () => {
    const today = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
    const r = await http()
      .put(`/api/v1/mentor/classes/${classId}/attendance`)
      .set(as('teach'))
      .send({ date: today, marks: [{ userId: ids.s1, present: true }, { userId: ids.s2, present: false, note: 'kasal' }, { userId: ids.other, present: true }] });
    expect(r.body.saved).toBe(2);
    expect((await http().put(`/api/v1/mentor/classes/${classId}/attendance`).set(as('teach')).send({ date: '2999-01-01', marks: [] })).body.code).toBe('attendance.future');
    const sheet = await http().get(`/api/v1/mentor/classes/${classId}/attendance`).query({ date: today }).set(as('teach'));
    expect(sheet.body.marks.find((m: { userId: string }) => m.userId === ids.s2)).toMatchObject({ present: false, note: 'kasal' });
    const d = await http().get(`/api/v1/mentor/classes/${classId}`).set(as('teach'));
    expect(d.body.members.find((m: { userId: string }) => m.userId === ids.s1).attendancePct).toBe(100);
    expect(d.body.members.find((m: { userId: string }) => m.userId === ids.s2).attendancePct).toBe(0);
    expect(d.body.attendanceDates).toEqual([today]);
    expect((await http().get('/api/v1/classes/mine').set(as('s2'))).body[0].attendance).toEqual({ present: 0, total: 1 });
  });

  it('homework: text answer → review → grade; lesson homework follows real progress', async () => {
    const t = await http().post(`/api/v1/mentor/classes/${classId}/assignments`).set(as('teach')).send({ title: 'Essay: My city', description: '150 words', type: 'text' });
    expect(t.status).toBe(201);
    textId = t.body.id;
    const n = await http().get('/api/v1/notifications').set(as('s1'));
    expect(n.body.items[0]).toMatchObject({ type: 'ASSIGNMENT', link: '/groups' });

    expect((await http().post(`/api/v1/mentor/assignments/${textId}/grade/${ids.s1}`).set(as('teach')).send({ score: 80 })).body.code).toBe('assignment.notSubmitted');
    await http().post(`/api/v1/classes/assignments/${textId}/submit`).set(as('s1')).send({ answer: 'Tashkent is a big city…' }).expect(200);
    expect((await http().post(`/api/v1/classes/assignments/${textId}/submit`).set(as('other')).send({ answer: 'x' })).body.code).toBe('class.notMember');
    let a = await http().get(`/api/v1/mentor/assignments/${textId}`).set(as('teach'));
    expect(a.body).toMatchObject({ toReview: 1, done: 0, total: 2 });
    expect((await http().post(`/api/v1/mentor/assignments/${textId}/grade/${ids.s1}`).set(as('other')).send({ score: 100 })).body.code).toBe('class.notYours');
    await http().post(`/api/v1/mentor/assignments/${textId}/grade/${ids.s1}`).set(as('teach')).send({ score: 85, note: 'Good linking words' }).expect(200);
    a = await http().get(`/api/v1/mentor/assignments/${textId}`).set(as('teach'));
    expect(a.body.submissions.find((s: { userId: string }) => s.userId === ids.s1)).toMatchObject({ status: 'reviewed', score: 85, answer: 'Tashkent is a big city…' });
    expect((await http().post(`/api/v1/classes/assignments/${textId}/submit`).set(as('s1')).send({ answer: 'changed' })).body.code).toBe('assignment.reviewed');
    const mine = await http().get('/api/v1/classes/mine').set(as('s1'));
    expect(mine.body[0].assignments[0]).toMatchObject({ status: 'reviewed', score: 85, note: 'Good linking words' });
    expect((await http().get('/api/v1/notifications').set(as('s1'))).body.items[0].type).toBe('FEEDBACK');

    const lessons = await http().get('/api/v1/mentor/lessons').set(as('teach'));
    expect(lessons.body.length).toBeGreaterThan(0);
    expect((await http().post(`/api/v1/mentor/classes/${classId}/assignments`).set(as('teach')).send({ title: 'Lesson', type: 'lesson' })).body.code).toBe('assignment.lesson');
    const la = await http().post(`/api/v1/mentor/classes/${classId}/assignments`).set(as('teach')).send({ title: 'Do lesson 1', type: 'lesson', lessonId: lessons.body[0].id, dueAt: new Date(Date.now() + 86400_000).toISOString() });
    expect(la.status).toBe(201);
    const la2 = await http().get(`/api/v1/mentor/assignments/${la.body.id}`).set(as('teach'));
    expect(la2.body).toMatchObject({ type: 'lesson', done: 0, total: 2 });
    expect(la2.body.lesson.title).toBe(lessons.body[0].title);
  });

  it('members can be removed or leave; a new code invalidates the old one', async () => {
    await http().delete(`/api/v1/mentor/classes/${classId}/members/${ids.s2}`).set(as('teach')).expect(204);
    expect((await http().get('/api/v1/classes/mine').set(as('s2'))).body).toEqual([]);
    await http().delete(`/api/v1/classes/${classId}/membership`).set(as('s1')).expect(204);
    expect((await http().get('/api/v1/classes/mine').set(as('s1'))).body).toEqual([]);
    const r = await http().post(`/api/v1/mentor/classes/${classId}/code`).set(as('teach'));
    expect(r.body.joinCode).not.toBe(code);
    expect((await http().post('/api/v1/classes/join').set(as('s1')).send({ code })).body.code).toBe('class.badCode');
    await http().post(`/api/v1/mentor/classes/${classId}/archive`).set(as('teach')).send({ archived: true }).expect(200);
    expect((await http().post('/api/v1/classes/join').set(as('s1')).send({ code: r.body.joinCode })).body.code).toBe('class.badCode');
  });
});
