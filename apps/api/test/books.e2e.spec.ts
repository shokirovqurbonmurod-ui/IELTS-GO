import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// 1×1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

/** Books library: licence rules, admin-only uploads, students see only published original/licensed books. */
describe('Books library (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let student = '';
  let admin = '';
  const http = () => request(app.getHttpServer());
  const as = (t: string) => ({ authorization: `Bearer ${t}` });
  const TITLE = 'E2E Original Workbook';
  const cleanup = async () => {
    await prisma.client.book.deleteMany({ where: { title: { startsWith: 'E2E ' } } });
    await prisma.client.user.deleteMany({ where: { email: { endsWith: '@books.e2e.test' } } });
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    student = (await http().post('/api/v1/auth/register').send({ fullName: 'Book Reader', email: `reader-${Date.now()}@books.e2e.test`, password: 'Passw0rd!' })).body.tokens.accessToken;
    admin = (await http().post('/api/v1/auth/login').send({ email: 'admin@demo.ieltsgo.uz', password: 'Demo12345' })).body.tokens.accessToken;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('students cannot use the admin endpoints', async () => {
    expect((await http().get('/api/v1/admin/books').set(as(student))).status).toBe(403);
    expect((await http().post('/api/v1/admin/books').set(as(student)).send({})).status).toBe(403);
  });

  it('rejects books without rights: reference-only, licensed without reference, unconfirmed', async () => {
    const base = { title: 'E2E Bad', category: 'STUDENT_BOOK', level: 'A1', rightsConfirmed: true };
    expect((await http().post('/api/v1/admin/books').set(as(admin)).send({ ...base, licenseStatus: 'REFERENCE_ONLY' })).status).toBe(400);
    expect((await http().post('/api/v1/admin/books').set(as(admin)).send({ ...base, licenseStatus: 'LICENSED' })).status).toBe(400);
    expect((await http().post('/api/v1/admin/books').set(as(admin)).send({ ...base, licenseStatus: 'ORIGINAL', rightsConfirmed: false })).status).toBe(400);
  });

  it('upload → publish → students read pages; drafts stay hidden', async () => {
    const created = await http()
      .post('/api/v1/admin/books')
      .set(as(admin))
      .send({ title: TITLE, category: 'WORKBOOK', level: 'A1', licenseStatus: 'ORIGINAL', rightsConfirmed: true });
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    // Not an image (e.g. a PDF) is refused, even when labelled as one
    const pdf = await http().put(`/api/v1/admin/books/${id}/pages/1`).set(as(admin)).set('content-type', 'image/png').send(Buffer.from('%PDF-1.7 fake'));
    expect(pdf.status).toBe(400);

    // Publishing with no pages fails
    expect((await http().post(`/api/v1/admin/books/${id}/publish`).set(as(admin))).status).toBe(409);

    for (const n of [1, 2]) {
      const up = await http().put(`/api/v1/admin/books/${id}/pages/${n}`).set(as(admin)).set('content-type', 'image/png').send(PNG);
      expect(up.status).toBe(200);
      expect(up.body.pageCount).toBe(n);
    }
    // Draft: invisible to students
    expect((await http().get('/api/v1/books?shelf=workbooks').set(as(student))).body.some((b: { id: string }) => b.id === id)).toBe(false);
    expect((await http().get(`/api/v1/books/${id}/pages/1`).set(as(student))).status).toBe(404);

    expect((await http().post(`/api/v1/admin/books/${id}/publish`).set(as(admin))).status).toBe(200);
    const list = await http().get('/api/v1/books?shelf=workbooks').set(as(student));
    expect(list.body.find((b: { id: string }) => b.id === id)?.pageCount).toBe(2);
    expect((await http().get('/api/v1/books?shelf=student-books').set(as(student))).body.some((b: { id: string }) => b.id === id)).toBe(false);

    const meta = await http().get(`/api/v1/books/${id}`).set(as(student));
    expect(meta.body.viewer).toMatch(/@books\.e2e\.test$/);
    const page = await http().get(`/api/v1/books/${id}/pages/2`).set(as(student));
    expect(page.status).toBe(200);
    expect(page.headers['content-type']).toBe('image/png');
    expect(page.headers['cache-control']).toBe('private, no-store');
    expect((await http().get(`/api/v1/books/${id}/pages/3`).set(as(student))).status).toBe(404);

    // Logged out: nothing
    expect((await http().get(`/api/v1/books/${id}/pages/1`)).status).toBe(401);
    expect((await http().get('/api/v1/books?shelf=nope').set(as(student))).status).toBe(400);
  });
});
