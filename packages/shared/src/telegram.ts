import { z } from 'zod';

/** Telegram bot: personal notifications and class group announcements. */
export const TELEGRAM_CODE_TTL_MIN = 15;

export const telegramNotifySchema = z.object({ notify: z.boolean() });
export const telegramAnnounceSchema = z.object({ text: z.string().trim().min(1, 'telegram.empty').max(1500, 'telegram.tooLong') });

export interface TelegramMe {
  /** The bot token is set on the server. */
  configured: boolean;
  botUsername: string | null;
  linked: { username: string | null; firstName: string | null; notify: boolean; linkedAt: string } | null;
}

export interface TelegramLinkCode {
  code: string;
  /** Deep link (users) or the command to send in the group (classes). */
  url: string | null;
  command: string;
  botUsername: string | null;
  expiresAt: string;
}

export interface ClassTelegramStatus {
  configured: boolean;
  botUsername: string | null;
  group: { title: string; linkedAt: string } | null;
}

export interface TelegramAdminStatus {
  configured: boolean;
  botUsername: string | null;
  webhook: { url: string; pendingUpdates: number; lastError: string | null; lastErrorAt: string | null } | null;
  /** Where Telegram should send updates. */
  expectedWebhook: string;
  linkedUsers: number;
  linkedGroups: number;
  sentToday: number;
  error: string | null;
}
