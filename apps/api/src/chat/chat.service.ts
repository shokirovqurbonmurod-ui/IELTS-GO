import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@ea/database';
import {
  CHAT_EDIT_WINDOW_MIN, CHAT_PAGE, PERMISSIONS,
  type ChatContact, type ChatContactKind, type ChatDetail, type ChatMessageView, type ChatPage, type ChatPageQuery, type ChatPerson,
  type ChatReportView, type ChatSendDto, type ChatSettingsDto, type ChatSummary,
} from '@ea/shared';
import type { RequestUser } from '../common/decorators.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const SUPPORT_PERMISSION = PERMISSIONS.USER_MANAGE;
const MAX_CHATS = 100;

const personSelect = { id: true, roles: { select: { role: { select: { name: true } } } }, profile: { select: { fullName: true, avatarUrl: true } } } as const;
type PersonRow = Prisma.UserGetPayload<{ select: typeof personSelect }>;

const person = (u: PersonRow): ChatPerson => ({ id: u.id, name: u.profile?.fullName ?? 'IELTS GO', avatarUrl: u.profile?.avatarUrl ?? null });
const isStaff = (u: PersonRow) => u.roles.some((r) => r.role.name !== 'STUDENT');
const fail = (code: string, message: string) => new ForbiddenException({ message, code });
const notFound = () => new NotFoundException({ message: 'Chat not found', code: 'chat.notFound' });
const snippet = (s: string) => (s.length > 140 ? `${s.slice(0, 140)}…` : s);

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}
  private get db() {
    return this.prisma.client;
  }

  /* ------------------------------------------------------------ access */

  /** Classes the user teaches or belongs to (not archived). */
  private myClasses(userId: string) {
    return this.db.class.findMany({
      where: { archived: false, OR: [{ teacherId: userId }, { members: { some: { userId } } }] },
      select: { id: true, name: true, teacherId: true, createdAt: true, members: { where: { userId }, select: { joinedAt: true } } },
    });
  }

  /** A member added lazily starts reading from the moment they joined the class. */
  private since(userId: string, c: { teacherId: string; createdAt: Date; members: { joinedAt: Date }[] }) {
    return c.teacherId === userId ? c.createdAt : (c.members[0]?.joinedAt ?? new Date());
  }

  /** Every live class gets one chat; the caller is added to the chats of their classes. */
  private async syncClassChats(userId: string) {
    const classes = await this.myClasses(userId);
    if (!classes.length) return;
    const existing = await this.db.conversation.findMany({ where: { classId: { in: classes.map((c) => c.id) } }, select: { id: true, classId: true } });
    const missing = classes.filter((c) => !existing.some((e) => e.classId === c.id));
    for (const c of missing) {
      const conv = await this.db.conversation.upsert({ where: { classId: c.id }, update: {}, create: { type: 'CLASS', classId: c.id }, select: { id: true, classId: true } });
      existing.push(conv);
    }
    await this.db.conversationMember.createMany({
      data: existing.map((e) => {
        const c = classes.find((x) => x.id === e.classId)!;
        return { conversationId: e.id, userId, lastReadAt: this.since(userId, c), joinedAt: this.since(userId, c) };
      }),
      skipDuplicates: true,
    });
  }

  /** Loads a chat the user may read. Class chats follow live class membership. */
  private async access(userId: string, id: string) {
    const conv = await this.db.conversation.findUnique({
      where: { id },
      include: { class: { select: { id: true, name: true, teacherId: true, archived: true, createdAt: true, members: { where: { userId }, select: { joinedAt: true } } } } },
    });
    if (!conv) throw notFound();
    if (conv.type === 'CLASS') {
      const c = conv.class;
      if (!c || c.archived || (c.teacherId !== userId && !c.members.length)) throw notFound();
      const at = this.since(userId, c);
      await this.db.conversationMember.createMany({ data: [{ conversationId: id, userId, lastReadAt: at, joinedAt: at }], skipDuplicates: true });
    } else {
      const m = await this.db.conversationMember.findUnique({ where: { conversationId_userId: { conversationId: id, userId } } });
      if (!m) throw notFound();
    }
    return conv;
  }

  /** People the user may start a direct chat with. */
  async contacts(user: RequestUser, q = ''): Promise<ChatContact[]> {
    const term = q.trim().slice(0, 60);
    const nameFilter = term ? { profile: { fullName: { contains: term, mode: 'insensitive' as const } } } : {};
    const classes = await this.db.class.findMany({
      where: { archived: false, OR: [{ teacherId: user.id }, { members: { some: { userId: user.id } } }] },
      select: { name: true, teacherId: true, teacher: { select: personSelect }, members: { where: { user: { status: 'ACTIVE', ...nameFilter } }, select: { user: { select: personSelect } }, take: 200 } },
    });
    const out = new Map<string, ChatContact>();
    const add = (u: PersonRow, kind: ChatContactKind, className: string | null) => {
      if (u.id === user.id || out.has(u.id)) return;
      out.set(u.id, { ...person(u), kind, className });
    };
    for (const c of classes) {
      const teaching = c.teacherId === user.id;
      if (!teaching && (!term || (c.teacher.profile?.fullName ?? '').toLowerCase().includes(term.toLowerCase()))) add(c.teacher, 'teacher', c.name);
      for (const m of c.members) add(m.user, teaching ? 'student' : 'classmate', c.name);
    }
    const support = await this.db.user.findMany({
      where: { status: 'ACTIVE', id: { not: user.id }, roles: { some: { role: { permissions: { some: { permission: { key: SUPPORT_PERMISSION } } } } } }, ...nameFilter },
      select: personSelect,
      take: 5,
    });
    for (const u of support) add(u, 'support', null);
    // Administrators can reach any active account by name.
    if (user.permissions.includes(SUPPORT_PERMISSION) && term.length >= 2) {
      const anyone = await this.db.user.findMany({ where: { status: 'ACTIVE', id: { not: user.id }, ...nameFilter }, select: personSelect, take: 20 });
      for (const u of anyone) add(u, 'user', null);
    }
    return [...out.values()].slice(0, 60);
  }

  private async contactKind(user: RequestUser, otherId: string): Promise<ChatContactKind | null> {
    const shared = await this.db.class.findFirst({
      where: {
        archived: false,
        OR: [
          { teacherId: user.id, members: { some: { userId: otherId } } },
          { teacherId: otherId, members: { some: { userId: user.id } } },
          { AND: [{ members: { some: { userId: user.id } } }, { members: { some: { userId: otherId } } }] },
        ],
      },
      select: { teacherId: true },
    });
    if (shared) return shared.teacherId === user.id ? 'student' : shared.teacherId === otherId ? 'teacher' : 'classmate';
    const other = await this.db.user.findFirst({
      where: { id: otherId, status: 'ACTIVE' },
      select: { roles: { select: { role: { select: { permissions: { select: { permission: { select: { key: true } } } } } } } } },
    });
    if (!other) return null;
    if (other.roles.some((r) => r.role.permissions.some((p) => p.permission.key === SUPPORT_PERMISSION))) return 'support';
    // Support staff may write to anyone (that is how they answer a learner).
    if (user.permissions.includes(SUPPORT_PERMISSION)) return 'user';
    return null;
  }

  async openDirect(user: RequestUser, otherId: string): Promise<{ id: string }> {
    if (otherId === user.id) throw fail('chat.self', 'You cannot message yourself');
    const kind = await this.contactKind(user, otherId);
    if (!kind) throw fail('chat.notAllowed', 'You can only message your teachers, classmates and support');
    const directKey = [user.id, otherId].sort().join(':');
    const conv = await this.db.conversation.upsert({ where: { directKey }, update: {}, create: { type: 'DIRECT', directKey }, select: { id: true } });
    await this.db.conversationMember.createMany({ data: [{ conversationId: conv.id, userId: user.id }, { conversationId: conv.id, userId: otherId }], skipDuplicates: true });
    return conv;
  }

  /* ------------------------------------------------------------ lists */

  private async unreadMap(userId: string, ids?: string[]) {
    const rows = await this.db.$queryRaw<{ id: string; n: bigint }[]>`
      select m.conversation_id as id, count(*) as n
      from chat_messages m
      join conversation_members cm on cm.conversation_id = m.conversation_id and cm.user_id = ${userId}::uuid
      where m.created_at > cm.last_read_at and m.sender_id <> ${userId}::uuid and m.deleted_at is null
      group by m.conversation_id`;
    const map = new Map(rows.map((r) => [r.id, Number(r.n)]));
    if (ids) for (const k of map.keys()) if (!ids.includes(k)) map.delete(k);
    return map;
  }

  /** Chats the user can see right now (class chats only while they are in the class). */
  private visibleWhere(userId: string): Prisma.ConversationWhereInput {
    return {
      members: { some: { userId } },
      OR: [{ type: 'DIRECT' }, { class: { archived: false, OR: [{ teacherId: userId }, { members: { some: { userId } } }] } }],
    };
  }

  async list(userId: string): Promise<ChatSummary[]> {
    await this.syncClassChats(userId);
    const convs = await this.db.conversation.findMany({
      where: this.visibleWhere(userId),
      orderBy: { lastMessageAt: 'desc' },
      take: MAX_CHATS,
      include: this.summaryInclude(userId),
    });
    const unread = await this.unreadMap(userId, convs.map((c) => c.id));
    return Promise.all(convs.map((c) => this.summary(userId, c, unread.get(c.id) ?? 0)));
  }

  async unreadTotal(userId: string) {
    await this.syncClassChats(userId);
    const visible = await this.db.conversation.findMany({ where: this.visibleWhere(userId), select: { id: true }, take: MAX_CHATS });
    const map = await this.unreadMap(userId, visible.map((v) => v.id));
    return [...map.values()].reduce((a, b) => a + b, 0);
  }

  private summaryInclude(userId: string) {
    return {
      class: { select: { name: true, teacherId: true, _count: { select: { members: true } } } },
      members: { where: { userId: { not: userId } }, take: 1, select: { blocked: true, user: { select: personSelect } } },
      messages: { orderBy: { createdAt: 'desc' as const }, take: 1, select: { body: true, deletedAt: true, createdAt: true, senderId: true, sender: { select: { profile: { select: { fullName: true } } } } } },
      _count: { select: { members: true } },
    } satisfies Prisma.ConversationInclude;
  }

  private async summary(
    userId: string,
    c: Prisma.ConversationGetPayload<{ include: ReturnType<ChatService['summaryInclude']> }>,
    unread: number,
  ): Promise<ChatSummary> {
    const peerRow = c.type === 'DIRECT' ? c.members[0]?.user : undefined;
    const last = c.messages[0];
    let kind: ChatContactKind = 'user';
    if (peerRow) kind = isStaff(peerRow) ? 'support' : 'user';
    return {
      id: c.id,
      type: c.type,
      title: c.type === 'CLASS' ? (c.class?.name ?? '') : peerRow ? person(peerRow).name : '—',
      peer: peerRow ? { ...person(peerRow), kind } : null,
      memberCount: c.type === 'CLASS' ? (c.class?._count.members ?? 0) + 1 : c._count.members,
      last: last
        ? { body: last.deletedAt ? null : snippet(last.body), senderName: last.sender.profile?.fullName ?? '', mine: last.senderId === userId, createdAt: last.createdAt.toISOString() }
        : null,
      unread,
      lastMessageAt: c.lastMessageAt.toISOString(),
    };
  }

  async detail(user: RequestUser, id: string): Promise<ChatDetail> {
    const conv = await this.access(user.id, id);
    const c = await this.db.conversation.findUniqueOrThrow({ where: { id }, include: this.summaryInclude(user.id) });
    const unread = (await this.unreadMap(user.id, [id])).get(id) ?? 0;
    const base = await this.summary(user.id, c, unread);
    const me = await this.db.conversationMember.findUniqueOrThrow({ where: { conversationId_userId: { conversationId: id, userId: user.id } } });
    const teacher = conv.type === 'CLASS' && conv.class?.teacherId === user.id;
    let members: ChatDetail['members'] = [];
    if (conv.type === 'CLASS' && conv.classId) {
      const cls = await this.db.class.findUniqueOrThrow({
        where: { id: conv.classId },
        select: { teacher: { select: personSelect }, members: { select: { user: { select: personSelect } }, take: 300, orderBy: { joinedAt: 'asc' } } },
      });
      members = [{ ...person(cls.teacher), staff: true }, ...cls.members.map((m) => ({ ...person(m.user), staff: isStaff(m.user) }))];
    } else if (c.members[0]) {
      members = [{ ...person(c.members[0].user), staff: isStaff(c.members[0].user) }];
    }
    const blockedByPeer = conv.type === 'DIRECT' && !!c.members[0]?.blocked;
    return {
      ...base,
      locked: conv.locked,
      canPost: !me.blocked && !blockedByPeer && (!conv.locked || teacher),
      canModerate: teacher,
      blockedByMe: me.blocked,
      blockedByPeer,
      members,
    };
  }

  /* ------------------------------------------------------------ messages */

  private messageInclude = {
    sender: { select: personSelect },
    replyTo: { select: { id: true, body: true, deletedAt: true, sender: { select: { profile: { select: { fullName: true } } } } } },
  } satisfies Prisma.ChatMessageInclude;

  private view(user: RequestUser, m: Prisma.ChatMessageGetPayload<{ include: ChatService['messageInclude'] }>, moderator: boolean): ChatMessageView {
    const mine = m.senderId === user.id;
    const deleted = !!m.deletedAt;
    return {
      id: m.id,
      sender: { ...person(m.sender), staff: isStaff(m.sender) },
      body: deleted ? null : m.body,
      deleted,
      editedAt: m.editedAt?.toISOString() ?? null,
      createdAt: m.createdAt.toISOString(),
      mine,
      canEdit: mine && !deleted && Date.now() - m.createdAt.getTime() < CHAT_EDIT_WINDOW_MIN * 60_000,
      canDelete: !deleted && (mine || moderator),
      replyTo: m.replyTo
        ? { id: m.replyTo.id, senderName: m.replyTo.sender.profile?.fullName ?? '', body: m.replyTo.deletedAt ? null : snippet(m.replyTo.body) }
        : null,
    };
  }

  private isModerator(user: RequestUser, conv: { type: string; class: { teacherId: string } | null }) {
    return conv.type === 'CLASS' && conv.class?.teacherId === user.id;
  }

  async messages(user: RequestUser, id: string, q: ChatPageQuery): Promise<ChatPage> {
    const conv = await this.access(user.id, id);
    const moderator = this.isModerator(user, conv);
    const pivot = q.before ?? q.after;
    const at = pivot ? (await this.db.chatMessage.findFirst({ where: { id: pivot, conversationId: id }, select: { createdAt: true } }))?.createdAt : undefined;
    if (pivot && !at) return { messages: [], hasMore: false };
    if (q.after) {
      const rows = await this.db.chatMessage.findMany({
        where: { conversationId: id, createdAt: { gt: at } },
        orderBy: { createdAt: 'asc' },
        take: CHAT_PAGE * 2,
        include: this.messageInclude,
      });
      return { messages: rows.map((m) => this.view(user, m, moderator)), hasMore: false };
    }
    const rows = await this.db.chatMessage.findMany({
      where: { conversationId: id, ...(at ? { createdAt: { lt: at } } : {}) },
      orderBy: { createdAt: 'desc' },
      take: CHAT_PAGE + 1,
      include: this.messageInclude,
    });
    const hasMore = rows.length > CHAT_PAGE;
    return { messages: rows.slice(0, CHAT_PAGE).reverse().map((m) => this.view(user, m, moderator)), hasMore };
  }

  async send(user: RequestUser, id: string, dto: ChatSendDto): Promise<ChatMessageView> {
    const conv = await this.access(user.id, id);
    if (conv.locked && !this.isModerator(user, conv)) throw fail('chat.locked', 'Only the teacher can write here now');
    if (conv.type === 'DIRECT') {
      const blocked = await this.db.conversationMember.count({ where: { conversationId: id, blocked: true } });
      if (blocked) throw fail('chat.blocked', 'This chat is blocked');
    }
    if (dto.replyToId) {
      const ok = await this.db.chatMessage.count({ where: { id: dto.replyToId, conversationId: id } });
      if (!ok) throw notFound();
    }
    const now = new Date();
    const [m] = await this.db.$transaction([
      this.db.chatMessage.create({ data: { conversationId: id, senderId: user.id, body: dto.body, replyToId: dto.replyToId ?? null, createdAt: now }, include: this.messageInclude }),
      this.db.conversation.update({ where: { id }, data: { lastMessageAt: now } }),
      this.db.conversationMember.update({ where: { conversationId_userId: { conversationId: id, userId: user.id } }, data: { lastReadAt: now } }),
    ]);
    return this.view(user, m, this.isModerator(user, conv));
  }

  private async ownMessage(user: RequestUser, messageId: string) {
    const m = await this.db.chatMessage.findUnique({ where: { id: messageId }, select: { id: true, conversationId: true, senderId: true, createdAt: true, deletedAt: true } });
    if (!m) throw notFound();
    const conv = await this.access(user.id, m.conversationId);
    return { m, conv };
  }

  async edit(user: RequestUser, messageId: string, body: string): Promise<ChatMessageView> {
    const { m, conv } = await this.ownMessage(user, messageId);
    if (m.senderId !== user.id || m.deletedAt) throw fail('chat.notAllowed', 'You can only edit your own messages');
    if (Date.now() - m.createdAt.getTime() >= CHAT_EDIT_WINDOW_MIN * 60_000) throw fail('chat.editExpired', 'Messages can be edited for 15 minutes');
    const row = await this.db.chatMessage.update({ where: { id: m.id }, data: { body, editedAt: new Date() }, include: this.messageInclude });
    return this.view(user, row, this.isModerator(user, conv));
  }

  async remove(user: RequestUser, messageId: string) {
    const { m, conv } = await this.ownMessage(user, messageId);
    const moderator = this.isModerator(user, conv);
    if (m.senderId !== user.id && !moderator) throw fail('chat.notAllowed', 'You can only delete your own messages');
    if (!m.deletedAt) await this.db.chatMessage.update({ where: { id: m.id }, data: { deletedAt: new Date(), deletedById: user.id } });
    if (m.senderId !== user.id) this.audit.log('chat.message.remove', { actorId: user.id, entityType: 'ChatMessage', entityId: m.id });
    return { ok: true };
  }

  async read(userId: string, id: string) {
    await this.access(userId, id);
    await this.db.conversationMember.update({ where: { conversationId_userId: { conversationId: id, userId } }, data: { lastReadAt: new Date() } });
    return { ok: true };
  }

  async settings(user: RequestUser, id: string, dto: ChatSettingsDto) {
    const conv = await this.access(user.id, id);
    if (dto.locked !== undefined) {
      if (!this.isModerator(user, conv)) throw fail('chat.notAllowed', 'Only the class teacher can lock this chat');
      await this.db.conversation.update({ where: { id }, data: { locked: dto.locked } });
    }
    if (dto.blocked !== undefined) {
      if (conv.type !== 'DIRECT') throw fail('chat.notAllowed', 'Only direct chats can be blocked');
      await this.db.conversationMember.update({ where: { conversationId_userId: { conversationId: id, userId: user.id } }, data: { blocked: dto.blocked } });
    }
    return this.detail(user, id);
  }

  async report(user: RequestUser, messageId: string, reason: string) {
    const { m } = await this.ownMessage(user, messageId);
    if (m.senderId === user.id) throw fail('chat.notAllowed', 'You cannot report your own message');
    await this.db.chatReport.upsert({
      where: { messageId_reporterId: { messageId, reporterId: user.id } },
      update: { reason, status: 'OPEN', resolvedAt: null, resolvedById: null },
      create: { messageId, reporterId: user.id, reason },
    });
    return { ok: true };
  }

  /* ------------------------------------------------------------ moderation (admins) */

  async reports(status: 'OPEN' | 'ALL' = 'OPEN'): Promise<ChatReportView[]> {
    const rows = await this.db.chatReport.findMany({
      where: status === 'OPEN' ? { status: 'OPEN' } : {},
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reporter: { select: personSelect },
        message: { include: { sender: { select: personSelect }, conversation: { select: { type: true, class: { select: { name: true } } } } } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      reason: r.reason,
      createdAt: r.createdAt.toISOString(),
      reporter: person(r.reporter),
      message: {
        id: r.message.id,
        body: r.message.body,
        deleted: !!r.message.deletedAt,
        createdAt: r.message.createdAt.toISOString(),
        sender: person(r.message.sender),
        chatType: r.message.conversation.type,
        chatTitle: r.message.conversation.class?.name ?? '',
      },
    }));
  }

  async resolve(adminId: string, reportId: string, action: 'hide' | 'dismiss') {
    const r = await this.db.chatReport.findUnique({ where: { id: reportId }, select: { messageId: true } });
    if (!r) throw new NotFoundException({ message: 'Report not found', code: 'chat.notFound' });
    const now = new Date();
    if (action === 'hide') await this.db.chatMessage.updateMany({ where: { id: r.messageId, deletedAt: null }, data: { deletedAt: now, deletedById: adminId } });
    // One decision closes every open report about the same message.
    await this.db.chatReport.updateMany({
      where: action === 'hide' ? { messageId: r.messageId, status: 'OPEN' } : { id: reportId },
      data: { status: action === 'hide' ? 'HIDDEN' : 'DISMISSED', resolvedAt: now, resolvedById: adminId },
    });
    this.audit.log(`chat.report.${action}`, { actorId: adminId, entityType: 'ChatMessage', entityId: r.messageId });
    return { ok: true };
  }

  openReports() {
    return this.db.chatReport.count({ where: { status: 'OPEN' } });
  }
}
