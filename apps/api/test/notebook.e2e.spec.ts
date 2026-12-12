import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Personal word notebook: owner-only CRUD, dictionary linking, search/tags, SRS review, badges. */
describe('Vocabulary notebook (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token = '';
  let other = '';
  const http = () => request(app.getHttpServer());
  const auth = (t = token) => ({ authorization: `Bearer ${t}` });
  const cleanup = () => prisma.client.user.deleteMany({ where: { email: { endsWith: '@notebook.e2e.test' } } });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    token = (await http().post('/api/v1/auth/register').send({ fullName: 'Notebook Owner', email: `n-${Date.now()}@notebook.e2e.test`, password: 'Passw0rd!' })).body.tokens.accessToken;
    other = (await http().post('/api/v1/auth/register').send({ fullName: 'Someone Else', email: `x-${Date.now()}@notebook.e2e.test`, password: 'Passw0rd!' })).body.tokens.accessToken;
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('creates entries, links dictionary words, refuses duplicates and bad input', async () => {
    expect((await http().get('/api/v1/notebook')).status).toBe(401);
    const word = await prisma.client.vocabularyWord.findFirstOrThrow({ where: { status: 'PUBLISHED', isDemo: false }, orderBy: { lemma: 'asc' } });
    const look = await http().get(`/api/v1/notebook/lookup?term=${encodeURIComponent(word.lemma.toUpperCase())}`).set(auth());
    expect(look.body).toMatchObject({ wordId: word.id, lemma: word.lemma, inNotebook: false });
    expect(look.body.meaning.length).toBeGreaterThan(0);
    expect((await http().get('/api/v1/notebook/lookup?term=zzqxwv').set(auth())).body).toEqual({});

    const a = await http().post('/api/v1/notebook').set(auth()).send({ term: `  ${word.lemma} `, meaning: 'my own meaning', tags: ['#Travel', 'ielts', 'ielts'] });
    expect(a.status).toBe(201);
    expect(a.body).toMatchObject({ term: word.lemma, status: 'NEW', tags: ['travel', 'ielts'], word: { id: word.id } });
    const b = await http().post('/api/v1/notebook').set(auth()).send({ term: 'break the ice', meaning: 'muzni yorish — tanishuvni boshlash', example: 'A joke can break the ice.', tags: ['idiom'] });
    expect(b.body.word).toBeNull();
    expect((await http().post('/api/v1/notebook').set(auth()).send({ term: 'BREAK the  ice', meaning: 'x' })).body.code).toBe('notebook.duplicate');
    expect((await http().post('/api/v1/notebook').set(auth()).send({ term: '', meaning: 'x' })).status).toBe(400);
    expect((await http().post('/api/v1/notebook').set(auth()).send({ term: 'ok', meaning: '' })).status).toBe(400);
    expect((await http().get(`/api/v1/notebook/lookup?term=${word.lemma}`).set(auth())).body.inNotebook).toBe(true);
  });

  it('lists with search, tags, status and stats; others see nothing', async () => {
    const all = await http().get('/api/v1/notebook').set(auth());
    expect(all.body.stats).toMatchObject({ total: 2, new: 2, due: 2, mastered: 0 });
    expect(all.body.tags).toEqual(expect.arrayContaining([{ tag: 'ielts', count: 1 }, { tag: 'idiom', count: 1 }]));
    expect((await http().get('/api/v1/notebook?q=ICE').set(auth())).body.items).toHaveLength(1);
    expect((await http().get('/api/v1/notebook?q=muzni').set(auth())).body.items).toHaveLength(1);
    expect((await http().get('/api/v1/notebook?tag=idiom').set(auth())).body.items[0].term).toBe('break the ice');
    expect((await http().get('/api/v1/notebook?status=MASTERED').set(auth())).body.items).toHaveLength(0);
    expect((await http().get('/api/v1/notebook?status=WRONG').set(auth())).status).toBe(400);
    expect((await http().get('/api/v1/notebook').set(auth(other))).body.stats.total).toBe(0);
  });

  it('edits and deletes only own entries', async () => {
    const id = (await http().get('/api/v1/notebook?tag=idiom').set(auth())).body.items[0].id;
    const e = await http().patch(`/api/v1/notebook/${id}`).set(auth()).send({ note: 'used in speaking part 1', tags: ['idiom', 'speaking'] });
    expect(e.body).toMatchObject({ note: 'used in speaking part 1', tags: ['idiom', 'speaking'] });
    expect((await http().patch(`/api/v1/notebook/${id}`).set(auth(other)).send({ note: 'hack' })).status).toBe(404);
    expect((await http().delete(`/api/v1/notebook/${id}`).set(auth(other))).status).toBe(404);
    const word = await prisma.client.vocabularyWord.findFirstOrThrow({ where: { status: 'PUBLISHED', isDemo: false }, orderBy: { lemma: 'asc' } });
    expect((await http().patch(`/api/v1/notebook/${id}`).set(auth()).send({ term: word.lemma })).body.code).toBe('notebook.duplicate');
  });

  it('reviews with SRS, gives XP once a day and feeds the sidebar badge', async () => {
    const q = await http().get('/api/v1/notebook/review').set(auth());
    expect(q.body).toHaveLength(2);
    const id = q.body[0].id;
    const r1 = await http().post(`/api/v1/notebook/${id}/review`).set(auth()).send({ grade: 'good' });
    expect(r1.body).toMatchObject({ xp: 1, item: { status: 'LEARNING' } });
    const r2 = await http().post(`/api/v1/notebook/${id}/review`).set(auth()).send({ grade: 'easy' });
    expect(r2.body.xp).toBe(0);
    expect((await http().post(`/api/v1/notebook/${id}/review`).set(auth()).send({ grade: 'nope' })).status).toBe(400);
    expect((await http().post(`/api/v1/notebook/${id}/review`).set(auth(other)).send({ grade: 'good' })).status).toBe(404);
    // Make it due again → counted in the badge.
    await prisma.client.notebookEntry.update({ where: { id }, data: { nextReviewAt: new Date(Date.now() - 60_000) } });
    expect((await http().get('/api/v1/notifications/badges').set(auth())).body.notebookDue).toBe(2); // the due one + the never-reviewed one
  });

  it('adds a dictionary word directly and exports everything', async () => {
    const word = await prisma.client.vocabularyWord.findFirstOrThrow({ where: { status: 'PUBLISHED', isDemo: false }, orderBy: { lemma: 'desc' } });
    const a = await http().post(`/api/v1/notebook/words/${word.id}`).set(auth());
    expect(a.body).toMatchObject({ term: word.lemma, word: { id: word.id } });
    expect((await http().post(`/api/v1/notebook/words/${word.id}`).set(auth())).body.code).toBe('notebook.duplicate');
    const ex = await http().get('/api/v1/notebook/export').set(auth());
    expect(ex.body).toHaveLength(3);
    const id = ex.body[0].id;
    expect((await http().delete(`/api/v1/notebook/${id}`).set(auth())).status).toBe(204);
    expect((await http().get('/api/v1/notebook').set(auth())).body.stats.total).toBe(2);
  });
});
