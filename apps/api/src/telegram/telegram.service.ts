import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import {
  PERMISSIONS, TELEGRAM_CODE_TTL_MIN,
  type ClassTelegramStatus, type TelegramAdminStatus, type TelegramLinkCode, type TelegramMe,
} from '@ea/shared';
import type { RequestUser } from '../common/decorators.js';
import { env } from '../config/env.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const FLUSH_MS = 15_000;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Telegram error with the HTTP-like code the Bot API returned (403 = bot blocked / kicked). */
class TelegramError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message);
  }
}

interface TgChat {
  id: number;
  type: 'private' | 'group' | 'supergroup' | 'channel';
  title?: string;
  username?: string;
  first_name?: string;
}
interface TgMessage {
  message_id: number;
  chat: TgChat;
  from?: { id: number; is_bot: boolean; username?: string; first_name?: string };
  text?: string;
  migrate_to_chat_id?: number;
}
export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  my_chat_member?: { chat: TgChat; new_chat_member: { status: string } };
}

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private timer?: ReturnType<typeof setInterval>;
  private flushing = false;
  private botName: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}
  private get db() {
    return this.prisma.client;
  }

  /* ------------------------------------------------------------ plumbing */

  get configured() {
    return !!env().TELEGRAM_BOT_TOKEN;
  }

  /** Secret Telegram must echo back on every webhook call. */
  webhookSecret() {
    const e = env();
    if (e.TELEGRAM_WEBHOOK_SECRET) return e.TELEGRAM_WEBHOOK_SECRET;
    return createHash('sha256').update(`ielts-go-webhook:${e.TELEGRAM_BOT_TOKEN ?? ''}`).digest('hex').slice(0, 48);
  }

  checkSecret(given: string | undefined) {
    if (!this.configured || !given) return false;
    const a = Buffer.from(given);
    const b = Buffer.from(this.webhookSecret());
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /** Calls the Bot API. The token never appears in logs or errors. */
  private async call<T>(method: string, body: Record<string, unknown> = {}): Promise<T> {
    const e = env();
    if (!e.TELEGRAM_BOT_TOKEN) throw new TelegramError(0, 'not configured');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(`${e.TELEGRAM_API_BASE}/bot${e.TELEGRAM_BOT_TOKEN}/${method}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; error_code?: number; description?: string };
      if (!json.ok) throw new TelegramError(json.error_code ?? res.status, json.description ?? `HTTP ${res.status}`);
      return json.result as T;
    } catch (err) {
      if (err instanceof TelegramError) throw err;
      throw new TelegramError(0, err instanceof Error && err.name === 'AbortError' ? 'timeout' : 'network error');
    } finally {
      clearTimeout(timer);
    }
  }

  async botUsername(): Promise<string | null> {
    if (!this.configured) return null;
    if (env().TELEGRAM_BOT_USERNAME) return env().TELEGRAM_BOT_USERNAME!.replace(/^@/, '');
    if (this.botName) return this.botName;
    try {
      this.botName = (await this.call<{ username: string }>('getMe')).username;
    } catch (e) {
      this.logger.warn(`getMe failed: ${(e as Error).message}`);
    }
    return this.botName;
  }

  async send(chatId: bigint | number | string, html: string) {
    return this.call('sendMessage', { chat_id: chatId.toString(), text: html, parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
  }

  private async newCode(kind: 'USER' | 'CLASS', userId: string, classId: string | null) {
    // One live code per person and purpose.
    await this.db.telegramCode.deleteMany({ where: { userId, kind, classId } });
    await this.db.telegramCode.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    const code = randomBytes(12).toString('base64url');
    const expiresAt = new Date(Date.now() + TELEGRAM_CODE_TTL_MIN * 60_000);
    await this.db.telegramCode.create({ data: { code, kind, userId, classId, expiresAt } });
    return { code, expiresAt };
  }

  private notConfigured() {
    return new ServiceUnavailableException({ message: 'Telegram bot is not connected yet', code: 'telegram.notConfigured' });
  }

  /* ------------------------------------------------------------ users */

  async me(userId: string): Promise<TelegramMe> {
    const link = await this.db.telegramLink.findUnique({ where: { userId } });
    return {
      configured: this.configured,
      botUsername: await this.botUsername(),
      linked: link ? { username: link.username, firstName: link.firstName, notify: link.notify, linkedAt: link.linkedAt.toISOString() } : null,
    };
  }

  async userCode(userId: string): Promise<TelegramLinkCode> {
    if (!this.configured) throw this.notConfigured();
    const bot = await this.botUsername();
    const { code, expiresAt } = await this.newCode('USER', userId, null);
    return { code, url: bot ? `https://t.me/${bot}?start=${code}` : null, command: `/start ${code}`, botUsername: bot, expiresAt: expiresAt.toISOString() };
  }

  async setNotify(userId: string, notify: boolean) {
    const r = await this.db.telegramLink.updateMany({ where: { userId }, data: { notify } });
    if (!r.count) throw new NotFoundException({ message: 'Telegram is not linked', code: 'telegram.notLinked' });
    return this.me(userId);
  }

  async unlink(userId: string) {
    const link = await this.db.telegramLink.findUnique({ where: { userId } });
    if (link) {
      await this.db.telegramLink.delete({ where: { userId } });
      this.send(link.chatId, 'IELTS GO: this Telegram account is no longer linked. / Akkaunt uzildi.').catch(() => undefined);
    }
    return this.me(userId);
  }

  /* ------------------------------------------------------------ classes */

  private async ownClass(actor: RequestUser, classId: string) {
    const c = await this.db.class.findUnique({ where: { id: classId }, select: { id: true, name: true, teacherId: true, archived: true } });
    if (!c || (c.teacherId !== actor.id && !actor.permissions.includes(PERMISSIONS.USER_MANAGE))) {
      throw new NotFoundException({ message: 'Class not found', code: 'class.notFound' });
    }
    return c;
  }

  async classStatus(actor: RequestUser, classId: string): Promise<ClassTelegramStatus> {
    await this.ownClass(actor, classId);
    const g = await this.db.classTelegram.findUnique({ where: { classId } });
    return { configured: this.configured, botUsername: await this.botUsername(), group: g ? { title: g.title, linkedAt: g.linkedAt.toISOString() } : null };
  }

  async classCode(actor: RequestUser, classId: string): Promise<TelegramLinkCode> {
    const c = await this.ownClass(actor, classId);
    if (c.archived) throw new ForbiddenException({ message: 'Class is archived', code: 'class.archived' });
    if (!this.configured) throw this.notConfigured();
    const bot = await this.botUsername();
    const { code, expiresAt } = await this.newCode('CLASS', actor.id, classId);
    return {
      code,
      url: bot ? `https://t.me/${bot}?startgroup=${code}` : null,
      command: `/link ${code}`,
      botUsername: bot,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async unlinkClass(actor: RequestUser, classId: string) {
    await this.ownClass(actor, classId);
    const g = await this.db.classTelegram.findUnique({ where: { classId } });
    if (g) {
      await this.db.classTelegram.delete({ where: { classId } });
      this.audit.log('telegram.class.unlink', { actorId: actor.id, entityType: 'class', entityId: classId });
    }
    return this.classStatus(actor, classId);
  }

  async announce(actor: RequestUser, classId: string, text: string) {
    const c = await this.ownClass(actor, classId);
    const g = await this.db.classTelegram.findUnique({ where: { classId } });
    if (!g) throw new NotFoundException({ message: 'No Telegram group linked', code: 'telegram.noGroup' });
    if (!this.configured) throw this.notConfigured();
    const author = await this.db.profile.findUnique({ where: { userId: actor.id }, select: { fullName: true } });
    try {
      await this.send(g.chatId, `📣 <b>${esc(c.name)}</b>\n\n${esc(text)}\n\n— ${esc(author?.fullName ?? 'IELTS GO')}`);
    } catch (e) {
      await this.dropDeadGroup(e, classId);
      throw new ServiceUnavailableException({ message: 'Telegram did not accept the message', code: 'telegram.sendFailed' });
    }
    this.audit.log('telegram.class.announce', { actorId: actor.id, entityType: 'class', entityId: classId });
    return { ok: true };
  }

  /** Best-effort post to a class group (new homework etc.). Never throws. */
  async postToClass(classId: string, html: string) {
    if (!this.configured) return;
    const g = await this.db.classTelegram.findUnique({ where: { classId } });
    if (!g) return;
    try {
      await this.send(g.chatId, html);
    } catch (e) {
      await this.dropDeadGroup(e, classId);
      this.logger.warn(`class post failed: ${(e as Error).message}`);
    }
  }

  private async dropDeadGroup(e: unknown, classId: string) {
    if (e instanceof TelegramError && (e.code === 403 || /chat not found/i.test(e.message))) {
      await this.db.classTelegram.deleteMany({ where: { classId } });
    }
  }

  newAssignmentText(className: string, title: string, description: string | null, dueAt: Date | null) {
    const due = dueAt ? `\n⏰ ${new Date(dueAt.getTime() + 5 * 3600_000).toISOString().slice(0, 16).replace('T', ' ')} (Toshkent)` : '';
    return `📝 <b>${esc(className)}</b>: ${esc(title)}${description ? `\n\n${esc(description.slice(0, 600))}` : ''}${due}\n\n<a href="${env().WEB_URL}/groups">IELTS GO</a>`;
  }

  /* ------------------------------------------------------------ webhook */

  async handle(update: TgUpdate) {
    try {
      if (update.my_chat_member) return await this.onMembership(update.my_chat_member);
      const m = update.message;
      if (!m) return;
      if (m.migrate_to_chat_id) {
        await this.db.classTelegram.updateMany({ where: { chatId: BigInt(m.chat.id) }, data: { chatId: BigInt(m.migrate_to_chat_id) } });
        return;
      }
      if (!m.text || m.from?.is_bot) return;
      const [rawCmd, arg = ''] = m.text.trim().split(/\s+/, 2);
      const cmd = rawCmd!.toLowerCase().replace(/@\w+$/, '');
      if (m.chat.type === 'private') await this.onPrivate(m, cmd, arg);
      else if (m.chat.type === 'group' || m.chat.type === 'supergroup') await this.onGroup(m, cmd, arg);
    } catch (e) {
      // Telegram retries failed webhooks; a bad update must not loop forever.
      this.logger.warn(`update ${update.update_id} failed: ${(e as Error).message}`);
    }
  }

  private async useCode(code: string, kind: 'USER' | 'CLASS') {
    if (!/^[\w-]{8,32}$/.test(code)) return null;
    const row = await this.db.telegramCode.findUnique({ where: { code } });
    if (!row || row.kind !== kind) return null;
    await this.db.telegramCode.delete({ where: { code } });
    return row.expiresAt > new Date() ? row : null;
  }

  private async onPrivate(m: TgMessage, cmd: string, arg: string) {
    const chatId = BigInt(m.chat.id);
    const web = env().WEB_URL;
    if (cmd === '/start' && arg) {
      const row = await this.useCode(arg, 'USER');
      if (!row) return void (await this.send(chatId, `⚠️ This link has expired. Open <a href="${web}/settings">IELTS GO → Settings</a> and press “Connect Telegram” again.\n\nHavola eskirgan. Sozlamalardan qaytadan ulang.`));
      // A Telegram account belongs to one IELTS GO user at a time.
      await this.db.telegramLink.deleteMany({ where: { chatId, userId: { not: row.userId } } });
      await this.db.telegramLink.upsert({
        where: { userId: row.userId },
        update: { chatId, username: m.from?.username ?? null, firstName: m.from?.first_name ?? null, notify: true, linkedAt: new Date() },
        create: { userId: row.userId, chatId, username: m.from?.username ?? null, firstName: m.from?.first_name ?? null },
      });
      this.audit.log('telegram.user.link', { actorId: row.userId, entityType: 'user', entityId: row.userId });
      return void (await this.send(chatId, '✅ <b>IELTS GO</b> connected! You will get reminders, homework and feedback here.\n\n✅ Ulandi! Eslatmalar, uy vazifalari va baholar shu yerga keladi.\n\n/stop — pause · to‘xtatish'));
    }
    if (cmd === '/stop') {
      await this.db.telegramLink.updateMany({ where: { chatId }, data: { notify: false } });
      return void (await this.send(chatId, '🔕 Notifications paused. Turn them on again in IELTS GO → Settings.\n\nBildirishnomalar to‘xtatildi.'));
    }
    const linked = await this.db.telegramLink.findUnique({ where: { chatId } });
    await this.send(
      chatId,
      linked
        ? `👋 You are connected to IELTS GO. Open the platform: ${web}/dashboard\n\n/stop — pause notifications`
        : `👋 This is the IELTS GO bot. To connect, open <a href="${web}/settings">Settings</a> on the platform and press “Connect Telegram”.\n\nUlash uchun platformadagi Sozlamalar bo‘limiga kiring.`,
    );
  }

  private async onGroup(m: TgMessage, cmd: string, arg: string) {
    if ((cmd !== '/link' && cmd !== '/start') || !arg) return;
    const chatId = BigInt(m.chat.id);
    const row = await this.useCode(arg, 'CLASS');
    if (!row?.classId) return void (await this.send(chatId, '⚠️ This code is not valid or has expired. Create a new one on the group page in IELTS GO.'));
    const c = await this.db.class.findUnique({ where: { id: row.classId }, select: { name: true, archived: true } });
    if (!c || c.archived) return;
    const title = (m.chat.title ?? c.name).slice(0, 255);
    await this.db.classTelegram.upsert({
      where: { classId: row.classId },
      update: { chatId, title, linkedById: row.userId, linkedAt: new Date() },
      create: { classId: row.classId, chatId, title, linkedById: row.userId },
    });
    this.audit.log('telegram.class.link', { actorId: row.userId, entityType: 'class', entityId: row.classId });
    await this.send(chatId, `✅ This chat is now linked to the IELTS GO group “${esc(c.name)}”. New homework and teacher announcements will appear here.\n\n✅ Guruh ulandi.`);
  }

  private async onMembership(u: NonNullable<TgUpdate['my_chat_member']>) {
    if (u.new_chat_member.status === 'left' || u.new_chat_member.status === 'kicked') {
      await this.db.classTelegram.deleteMany({ where: { chatId: BigInt(u.chat.id) } });
      if (u.chat.type === 'private') await this.db.telegramLink.updateMany({ where: { chatId: BigInt(u.chat.id) }, data: { notify: false } });
    }
  }

  /* ------------------------------------------------------------ notification forwarding */

  onModuleInit() {
    if (env().NODE_ENV === 'test') return;
    this.timer = setInterval(() => void this.flush(), FLUSH_MS);
    this.timer.unref?.();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /**
   * Sends new in-app notifications to linked Telegram accounts. Rows are claimed with
   * SKIP LOCKED, so several API instances never send the same notification twice.
   */
  async flush(): Promise<number> {
    if (!this.configured || this.flushing) return 0;
    this.flushing = true;
    try {
      const rows = await this.db.$queryRaw<{ id: string; title: string; body: string; link: string | null; chat_id: bigint; user_id: string }[]>`
        update notifications n set telegram_sent_at = now()
        from telegram_links l
        where n.id in (
          select n2.id from notifications n2
          join telegram_links l2 on l2.user_id = n2.user_id
          where n2.telegram_sent_at is null and l2.notify and n2.created_at > l2.linked_at and n2.created_at > now() - interval '6 hours'
          order by n2.created_at
          limit 40
          for update of n2 skip locked
        ) and l.user_id = n.user_id
        returning n.id, n.title, n.body, n.link, l.chat_id, n.user_id`;
      const web = env().WEB_URL;
      for (const r of rows) {
        const link = r.link?.startsWith('/') ? `\n\n<a href="${web}${esc(r.link)}">IELTS GO →</a>` : '';
        try {
          await this.send(r.chat_id, `🔔 <b>${esc(r.title)}</b>\n${esc(r.body.slice(0, 1200))}${link}`);
        } catch (e) {
          // The person blocked the bot: stop trying until they reconnect.
          if (e instanceof TelegramError && e.code === 403) await this.db.telegramLink.updateMany({ where: { userId: r.user_id }, data: { notify: false } });
          else this.logger.warn(`notification ${r.id} not delivered: ${(e as Error).message}`);
        }
      }
      return rows.length;
    } catch (e) {
      this.logger.error(`flush failed: ${(e as Error).message}`);
      return 0;
    } finally {
      this.flushing = false;
    }
  }

  /* ------------------------------------------------------------ admin */

  expectedWebhook() {
    return `${env().API_PUBLIC_URL.replace(/\/$/, '')}/api/v1/telegram/webhook`;
  }

  async adminStatus(): Promise<TelegramAdminStatus> {
    const since = new Date(Date.now() - 86_400_000);
    const [linkedUsers, linkedGroups, sentToday] = await Promise.all([
      this.db.telegramLink.count(),
      this.db.classTelegram.count(),
      this.db.notification.count({ where: { telegramSentAt: { gte: since } } }),
    ]);
    const base = { configured: this.configured, expectedWebhook: this.expectedWebhook(), linkedUsers, linkedGroups, sentToday };
    if (!this.configured) return { ...base, botUsername: null, webhook: null, error: null };
    try {
      const w = await this.call<{ url: string; pending_update_count: number; last_error_message?: string; last_error_date?: number }>('getWebhookInfo');
      return {
        ...base,
        botUsername: await this.botUsername(),
        webhook: {
          url: w.url,
          pendingUpdates: w.pending_update_count,
          lastError: w.last_error_message ?? null,
          lastErrorAt: w.last_error_date ? new Date(w.last_error_date * 1000).toISOString() : null,
        },
        error: null,
      };
    } catch (e) {
      return { ...base, botUsername: null, webhook: null, error: (e as Error).message };
    }
  }

  async setupWebhook(actorId: string) {
    if (!this.configured) throw this.notConfigured();
    try {
      await this.call('setWebhook', {
        url: this.expectedWebhook(),
        secret_token: this.webhookSecret(),
        allowed_updates: ['message', 'my_chat_member'],
        drop_pending_updates: false,
      });
      await this.call('setMyCommands', {
        commands: [
          { command: 'start', description: 'Connect IELTS GO / Ulash' },
          { command: 'link', description: 'Link this group to a class / Guruhni ulash' },
          { command: 'stop', description: 'Pause notifications / To‘xtatish' },
        ],
      });
    } catch (e) {
      throw new ServiceUnavailableException({ message: `Telegram refused: ${(e as Error).message}`, code: 'telegram.sendFailed' });
    }
    this.audit.log('telegram.webhook.set', { actorId });
    return this.adminStatus();
  }
}
