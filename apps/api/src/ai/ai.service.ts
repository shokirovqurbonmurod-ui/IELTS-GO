import { HttpException, HttpStatus, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '@ea/database';
import { AI_DAILY_MESSAGES, toLocalIsoDate, type AiAgentKey, type AiChatMessage, type AiConversationSummary, type AiConversationView, type AiReply, type AiStatus, type CefrLevel } from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { BillingService } from '../billing/billing.service.js';
import { AiClient, costMicroUsd } from './ai-client.js';
import { tutorSystem } from './prompts.js';

/** How many earlier messages are sent back as context. */
const HISTORY = 20;
const MAX_CONVERSATIONS = 200;

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly billing: BillingService,
    readonly ai: AiClient,
  ) {}
  private get db() {
    return this.prisma.client;
  }

  private async day(userId: string, now: Date) {
    const p = await this.db.profile.findUnique({ where: { userId }, select: { timezone: true } });
    return new Date(`${toLocalIsoDate(now, p?.timezone ?? 'Asia/Tashkent')}T00:00:00Z`);
  }

  /** Daily allowance by plan, as on the pricing page (a free trial counts as its plan). */
  async limit(userId: string) {
    return AI_DAILY_MESSAGES[await this.billing.planKey(userId)];
  }

  async status(userId: string, now = new Date()): Promise<AiStatus> {
    const [limit, row] = await Promise.all([this.limit(userId), this.db.aiUsage.findUnique({ where: { userId_date: { userId, date: await this.day(userId, now) } } })]);
    return { available: this.ai.available, limit, used: row?.messages ?? 0 };
  }

  /** Takes one message from today's allowance atomically; throws ai.limit when it is used up. */
  async reserve(userId: string, now = new Date()) {
    if (!this.ai.available) throw new ServiceUnavailableException({ message: 'AI is not configured', code: 'ai.unavailable' });
    const limit = await this.limit(userId);
    const date = await this.day(userId, now);
    const n = await this.db.$executeRaw`
      INSERT INTO ai_usage (user_id, date, messages) VALUES (${userId}::uuid, ${date}::date, 1)
      ON CONFLICT (user_id, date) DO UPDATE SET messages = ai_usage.messages + 1 WHERE ai_usage.messages < ${limit}`;
    if (n === 0 || limit === 0) {
      if (limit === 0) await this.refund(userId, date);
      throw new HttpException({ message: 'Daily AI limit reached', code: 'ai.limit' }, HttpStatus.TOO_MANY_REQUESTS);
    }
    return date;
  }

  async refund(userId: string, date: Date) {
    await this.db.aiUsage.updateMany({ where: { userId, date, messages: { gt: 0 } }, data: { messages: { decrement: 1 } } });
  }

  async record(userId: string, date: Date, inTok: number, outTok: number) {
    await this.db.aiUsage.update({
      where: { userId_date: { userId, date } },
      data: { tokens: { increment: inTok + outTok }, costMicroUsd: { increment: BigInt(costMicroUsd(inTok, outTok)) } },
    });
  }

  /* ------------------------------ conversations ------------------------------ */

  private summary(c: { id: string; agent: string; title: string | null; updatedAt: Date; _count: { messages: number } }): AiConversationSummary {
    return { id: c.id, agent: c.agent as AiAgentKey, title: c.title, updatedAt: c.updatedAt.toISOString(), messages: c._count.messages };
  }
  private msg(m: { id: string; role: string; content: string; createdAt: Date }): AiChatMessage {
    return { id: m.id, role: m.role as 'USER' | 'ASSISTANT', content: m.content, createdAt: m.createdAt.toISOString() };
  }

  async list(userId: string): Promise<AiConversationSummary[]> {
    const rows = await this.db.aiConversation.findMany({
      where: { userId, archived: false, contextType: null },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      include: { _count: { select: { messages: true } } },
    });
    return rows.map((c) => this.summary(c));
  }

  async start(userId: string, agent: AiAgentKey): Promise<AiConversationSummary> {
    const count = await this.db.aiConversation.count({ where: { userId, archived: false } });
    if (count >= MAX_CONVERSATIONS) throw new HttpException({ message: 'Too many conversations', code: 'ai.tooMany' }, HttpStatus.CONFLICT);
    const c = await this.db.aiConversation.create({ data: { userId, agent }, include: { _count: { select: { messages: true } } } });
    return this.summary(c);
  }

  private async own(userId: string, id: string) {
    const c = await this.db.aiConversation.findFirst({ where: { id, userId, archived: false } });
    if (!c) throw new NotFoundException({ message: 'Conversation not found', code: 'ai.notFound' });
    return c;
  }

  async get(userId: string, id: string): Promise<AiConversationView> {
    await this.own(userId, id);
    const c = await this.db.aiConversation.findUniqueOrThrow({
      where: { id },
      include: { _count: { select: { messages: true } }, messages: { where: { role: { in: ['USER', 'ASSISTANT'] } }, orderBy: { createdAt: 'asc' }, take: 400 } },
    });
    return { ...this.summary(c), items: c.messages.map((m) => this.msg(m)) };
  }

  async remove(userId: string, id: string) {
    await this.own(userId, id);
    await this.db.aiConversation.delete({ where: { id } });
    return { ok: true };
  }

  async send(userId: string, id: string, content: string, now = new Date()): Promise<AiReply> {
    const conv = await this.own(userId, id);
    const date = await this.reserve(userId, now);
    const [profile, history] = await Promise.all([
      this.db.profile.findUnique({ where: { userId }, select: { fullName: true, currentLevel: true, locale: true } }),
      this.db.aiMessage.findMany({ where: { conversationId: id, role: { in: ['USER', 'ASSISTANT'] } }, orderBy: { createdAt: 'desc' }, take: HISTORY }),
    ]);
    const turns = history.reverse().map((m) => ({ role: m.role === 'USER' ? ('user' as const) : ('assistant' as const), content: m.content }));
    // The API needs the first turn to be the learner's.
    while (turns[0]?.role === 'assistant') turns.shift();
    turns.push({ role: 'user', content });

    const system = tutorSystem(conv.agent as AiAgentKey, { name: profile?.fullName?.split(' ')[0] ?? 'Learner', level: (profile?.currentLevel as CefrLevel) ?? null, locale: (profile?.locale ?? 'uz') as 'uz' | 'ru' | 'en' });
    const r = await this.ai.chat(system, turns, conv.agent === 'WRITING_COACH' ? 'medium' : 'low');
    if (!r.ok) {
      await this.refund(userId, date);
      throw new HttpException({ message: 'AI could not answer', code: r.reason === 'refused' ? 'ai.refused' : 'ai.failed' }, HttpStatus.BAD_GATEWAY);
    }
    const reply = await this.db.$transaction(async (tx) => {
      await tx.aiMessage.create({ data: { conversationId: id, role: 'USER', content, createdAt: now } });
      const a = await tx.aiMessage.create({
        data: { conversationId: id, role: 'ASSISTANT', content: r.value, promptTokens: r.inputTokens, completionTokens: r.outputTokens, data: { model: r.model } as Prisma.InputJsonValue, createdAt: new Date(now.getTime() + 1) },
      });
      await tx.aiConversation.update({ where: { id }, data: { title: conv.title ?? content.replace(/\s+/g, ' ').slice(0, 80), updatedAt: new Date() } });
      return a;
    });
    await this.record(userId, date, r.inputTokens, r.outputTokens);
    return { message: this.msg(reply), status: await this.status(userId, now) };
  }
}
