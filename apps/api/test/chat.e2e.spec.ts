import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Chat: class group chats, direct messages within allowed contacts, edit/delete, lock, block, reports. */
describe('Chat (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ authorization: `Bearer ${tokens[who]}` });
  const cleanup = async () => {
    const uid = (await prisma.client.user.findMany({ where: { email: { endsWith: '@chat.e2e.test' } }, select: { id: true } })).map((u) => u.id);
    await prisma.client.class.deleteMany({ where: { teacherId: { in: uid } } });
    await prisma.client.conversation.deleteMany({ where: { type: 'DIRECT', members: { some: { userId: { in: uid } } } } });
    await prisma.client.user.deleteMany({ where: { id: { in: uid } } });
  };
  async function user(who: string, role?: string) {
    const email = `${who}-${Date.now()}@chat.e2e.test`;
    const r = await http().post('/api/v1/auth/register').send({ fullName: `User ${who}`, email, password: 'Passw0rd!' });
    ids[who] = r.body.user.id;
    tokens[who] = r.body.tokens.accessToken;
    if (role) {
      const rr = await prisma.client.role.findUniqueOrThrow({ where: { name: role } });
      await prisma.client.userRole.create({ data: { userId: ids[who]!, roleId: rr.id } });
      tokens[who] = (await http().post('/api/v1/auth/login').send({ email, password: 'Passw0rd!' })).body.tokens.accessToken;
    }
  }
  let classChat = '';
  let dm = '';
  let msgA = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await cleanup();
    await user('teach', 'TEACHER');
    await user('s1');
    await user('s2');
    await user('stranger');
    await user('adm', 'ADMIN');
    const c = await http().post('/api/v1/mentor/classes').set(as('teach')).send({ name: 'Chat group A2' });
    expect(c.status).toBe(201);
    await http().post('/api/v1/classes/join').set(as('s1')).send({ code: c.body.joinCode }).expect(200);
    await http().post('/api/v1/classes/join').set(as('s2')).send({ code: c.body.joinCode }).expect(200);
  });
  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('gives every class one group chat that only its members can read', async () => {
    expect((await http().get('/api/v1/chat')).status).toBe(401);
    const list = await http().get('/api/v1/chat').set(as('s1')).expect(200);
    const cls = list.body.find((x: { type: string; title: string }) => x.type === 'CLASS' && x.title === 'Chat group A2');
    expect(cls).toMatchObject({ memberCount: 3, unread: 0, last: null });
    classChat = cls.id;
    expect((await http().get('/api/v1/chat').set(as('teach'))).body.map((x: { id: string }) => x.id)).toContain(classChat);
    expect((await http().get(`/api/v1/chat/${classChat}`).set(as('stranger'))).status).toBe(404);
    expect((await http().get(`/api/v1/chat/${classChat}/messages`).set(as('stranger'))).status).toBe(404);
    expect((await http().post(`/api/v1/chat/${classChat}/messages`).set(as('stranger')).send({ body: 'hi' })).status).toBe(404);
    const d = await http().get(`/api/v1/chat/${classChat}`).set(as('teach')).expect(200);
    expect(d.body).toMatchObject({ canModerate: true, canPost: true, locked: false });
    expect(d.body.members).toHaveLength(3);
  });

  it('sends, replies, counts unread and marks read', async () => {
    const a = await http().post(`/api/v1/chat/${classChat}/messages`).set(as('s1')).send({ body: '  Hello class!\r\n\r\n\r\n\r\n\r\nSee you  ' });
    expect(a.status).toBe(201);
    expect(a.body).toMatchObject({ body: 'Hello class!\n\n\nSee you', mine: true, canEdit: true, canDelete: true });
    msgA = a.body.id;
    const b = await http().post(`/api/v1/chat/${classChat}/messages`).set(as('teach')).send({ body: 'Welcome!', replyToId: msgA });
    expect(b.body.replyTo).toMatchObject({ id: msgA, senderName: 'User s1' });
    expect(b.body.sender.staff).toBe(true);
    expect((await http().post(`/api/v1/chat/${classChat}/messages`).set(as('s1')).send({ body: '   ' })).body.issues[0].message).toBe('chat.empty');
    expect((await http().post(`/api/v1/chat/${classChat}/messages`).set(as('s1')).send({ body: 'x'.repeat(2001) })).body.issues[0].message).toBe('chat.tooLong');

    const s2 = await http().get('/api/v1/chat').set(as('s2'));
    expect(s2.body.find((x: { id: string }) => x.id === classChat)).toMatchObject({ unread: 2, last: { body: 'Welcome!', mine: false } });
    expect((await http().get('/api/v1/notifications/badges').set(as('s2'))).body.chatUnread).toBe(2);
    expect((await http().get('/api/v1/notifications/badges').set(as('s1'))).body.chatUnread).toBe(1);
    const page = await http().get(`/api/v1/chat/${classChat}/messages`).set(as('s2')).expect(200);
    expect(page.body.messages.map((m: { body: string }) => m.body)).toEqual(['Hello class!\n\n\nSee you', 'Welcome!']);
    expect(page.body.messages[0]).toMatchObject({ mine: false, canEdit: false, canDelete: false });
    const after = await http().get(`/api/v1/chat/${classChat}/messages?after=${msgA}`).set(as('s2'));
    expect(after.body.messages).toHaveLength(1);
    await http().post(`/api/v1/chat/${classChat}/read`).set(as('s2')).expect(200);
    expect((await http().get('/api/v1/notifications/badges').set(as('s2'))).body.chatUnread).toBe(0);
  });

  it('edits own messages only, deletes own, teacher moderates', async () => {
    expect((await http().patch(`/api/v1/chat/messages/${msgA}`).set(as('s2')).send({ body: 'hack' })).status).toBe(403);
    const e = await http().patch(`/api/v1/chat/messages/${msgA}`).set(as('s1')).send({ body: 'Hello everyone!' });
    expect(e.body).toMatchObject({ body: 'Hello everyone!' });
    expect(e.body.editedAt).toBeTruthy();
    await prisma.client.chatMessage.update({ where: { id: msgA }, data: { createdAt: new Date(Date.now() - 16 * 60_000) } });
    expect((await http().patch(`/api/v1/chat/messages/${msgA}`).set(as('s1')).send({ body: 'late' })).body.code).toBe('chat.editExpired');
    const bad = await http().post(`/api/v1/chat/${classChat}/messages`).set(as('s2')).send({ body: 'rude words' });
    expect((await http().delete(`/api/v1/chat/messages/${bad.body.id}`).set(as('s1'))).status).toBe(403);
    await http().delete(`/api/v1/chat/messages/${bad.body.id}`).set(as('teach')).expect(200);
    const page = await http().get(`/api/v1/chat/${classChat}/messages`).set(as('s1'));
    const gone = page.body.messages.find((m: { id: string }) => m.id === bad.body.id);
    expect(gone).toMatchObject({ deleted: true, body: null });
  });

  it('teacher can lock the class chat', async () => {
    expect((await http().patch(`/api/v1/chat/${classChat}`).set(as('s1')).send({ locked: true })).status).toBe(403);
    const r = await http().patch(`/api/v1/chat/${classChat}`).set(as('teach')).send({ locked: true });
    expect(r.body.locked).toBe(true);
    expect((await http().get(`/api/v1/chat/${classChat}`).set(as('s1'))).body.canPost).toBe(false);
    expect((await http().post(`/api/v1/chat/${classChat}/messages`).set(as('s1')).send({ body: 'hi' })).body.code).toBe('chat.locked');
    expect((await http().post(`/api/v1/chat/${classChat}/messages`).set(as('teach')).send({ body: 'Homework is posted' })).status).toBe(201);
    await http().patch(`/api/v1/chat/${classChat}`).set(as('teach')).send({ locked: false }).expect(200);
  });

  it('direct messages only between allowed contacts; blocking stops sending', async () => {
    const contacts = (await http().get('/api/v1/chat/contacts').set(as('s1'))).body;
    const support = (await http().get('/api/v1/chat/contacts?q=User%20adm').set(as('s1'))).body;
    expect(support.find((c: { id: string }) => c.id === ids.adm)?.kind).toBe('support');
    const kinds = Object.fromEntries(contacts.map((c: { id: string; kind: string }) => [c.id, c.kind]));
    expect(kinds[ids.teach!]).toBe('teacher');
    expect(kinds[ids.s2!]).toBe('classmate');
    expect(kinds[ids.stranger!]).toBeUndefined();
    expect(JSON.stringify(contacts)).not.toContain('@chat.e2e.test');
    expect((await http().post('/api/v1/chat/direct').set(as('s1')).send({ userId: ids.stranger })).body.code).toBe('chat.notAllowed');
    expect((await http().post('/api/v1/chat/direct').set(as('s1')).send({ userId: ids.s1 })).body.code).toBe('chat.self');
    const d1 = await http().post('/api/v1/chat/direct').set(as('s1')).send({ userId: ids.s2 });
    const d2 = await http().post('/api/v1/chat/direct').set(as('s2')).send({ userId: ids.s1 });
    expect(d1.body.id).toBe(d2.body.id);
    dm = d1.body.id;
    expect((await http().get(`/api/v1/chat/${dm}`).set(as('teach'))).status).toBe(404);
    await http().post(`/api/v1/chat/${dm}/messages`).set(as('s1')).send({ body: 'Shall we practise speaking?' }).expect(201);
    const det = await http().get(`/api/v1/chat/${dm}`).set(as('s2'));
    expect(det.body).toMatchObject({ type: 'DIRECT', title: 'User s1', unread: 1, peer: { id: ids.s1 } });
    await http().patch(`/api/v1/chat/${dm}`).set(as('s2')).send({ blocked: true }).expect(200);
    expect((await http().post(`/api/v1/chat/${dm}/messages`).set(as('s1')).send({ body: 'hello?' })).body.code).toBe('chat.blocked');
    expect((await http().get(`/api/v1/chat/${dm}`).set(as('s1'))).body).toMatchObject({ blockedByPeer: true, canPost: false });
    await http().patch(`/api/v1/chat/${dm}`).set(as('s2')).send({ blocked: false }).expect(200);
    // Support answers anyone; a stranger can reach support.
    expect((await http().post('/api/v1/chat/direct').set(as('stranger')).send({ userId: ids.adm })).status).toBe(201);
    expect((await http().get('/api/v1/chat/contacts?q=stranger').set(as('adm'))).body.some((c: { id: string }) => c.id === ids.stranger)).toBe(true);
    expect((await http().post('/api/v1/chat/direct').set(as('adm')).send({ userId: ids.s2 })).status).toBe(201);
  });

  it('reports go to the moderation queue; hiding removes the message', async () => {
    const m = await http().post(`/api/v1/chat/${dm}/messages`).set(as('s1')).send({ body: 'spam spam' });
    expect((await http().post(`/api/v1/chat/messages/${m.body.id}/report`).set(as('s1')).send({})).status).toBe(403);
    await http().post(`/api/v1/chat/messages/${m.body.id}/report`).set(as('s2')).send({ reason: 'Spam' }).expect(200);
    expect((await http().post(`/api/v1/chat/messages/${m.body.id}/report`).set(as('stranger')).send({})).status).toBe(404);
    expect((await http().get('/api/v1/admin/chat-reports').set(as('teach'))).status).toBe(403);
    const q = await http().get('/api/v1/admin/chat-reports').set(as('adm')).expect(200);
    const rep = q.body.find((r: { message: { id: string } }) => r.message.id === m.body.id);
    expect(rep).toMatchObject({ reason: 'Spam', message: { body: 'spam spam', chatType: 'DIRECT' } });
    expect((await http().get('/api/v1/notifications/badges').set(as('adm'))).body.chatReports).toBeGreaterThan(0);
    await http().post(`/api/v1/admin/chat-reports/${rep.id}`).set(as('adm')).send({ action: 'hide' }).expect(200);
    const page = await http().get(`/api/v1/chat/${dm}/messages`).set(as('s2'));
    expect(page.body.messages.find((x: { id: string }) => x.id === m.body.id)).toMatchObject({ deleted: true });
    const q2 = await http().get('/api/v1/admin/chat-reports').set(as('adm'));
    expect(q2.body.some((r: { id: string }) => r.id === rep.id)).toBe(false);
  });

  it('leaving the class removes access to its chat', async () => {
    await prisma.client.classMember.deleteMany({ where: { userId: ids.s2 } });
    expect((await http().get(`/api/v1/chat/${classChat}`).set(as('s2'))).status).toBe(404);
    expect((await http().get('/api/v1/chat').set(as('s2'))).body.some((x: { id: string }) => x.id === classChat)).toBe(false);
  });
});
