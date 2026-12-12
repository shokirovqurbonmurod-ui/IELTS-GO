import { z } from 'zod';

/** In-platform chat: direct messages and one group chat per class. Plain text only. */
export const CHAT_MESSAGE_MAX = 2000;
export const CHAT_PAGE = 50;
/** Own messages can be edited for this long after sending. */
export const CHAT_EDIT_WINDOW_MIN = 15;
export const CHAT_TYPES = ['DIRECT', 'CLASS'] as const;
export type ChatType = (typeof CHAT_TYPES)[number];

const body = z
  .string()
  .transform((s) => s.replace(/\r\n/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim())
  .pipe(z.string().min(1, 'chat.empty').max(CHAT_MESSAGE_MAX, 'chat.tooLong'));

const id = z.string().regex(/^[0-9a-f-]{36}$/i);

export const chatSendSchema = z.object({ body, replyToId: id.nullish() });
export type ChatSendDto = z.infer<typeof chatSendSchema>;
export const chatEditSchema = z.object({ body });
export const chatDirectSchema = z.object({ userId: id });
export const chatReportSchema = z.object({ reason: z.string().trim().max(300).optional().default('') });
export const chatSettingsSchema = z.object({ locked: z.boolean().optional(), blocked: z.boolean().optional() });
export type ChatSettingsDto = z.infer<typeof chatSettingsSchema>;
export const chatPageSchema = z.object({ before: id.optional(), after: id.optional() });
export type ChatPageQuery = z.infer<typeof chatPageSchema>;
export const chatReportActionSchema = z.object({ action: z.enum(['hide', 'dismiss']) });

export type ChatContactKind = 'teacher' | 'classmate' | 'student' | 'support' | 'user';

export interface ChatPerson {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface ChatContact extends ChatPerson {
  kind: ChatContactKind;
  /** Class that connects you, when there is one. */
  className: string | null;
}

export interface ChatSummary {
  id: string;
  type: ChatType;
  title: string;
  /** The other person in a direct chat. */
  peer: (ChatPerson & { kind: ChatContactKind }) | null;
  memberCount: number;
  last: { body: string | null; senderName: string; mine: boolean; createdAt: string } | null;
  unread: number;
  lastMessageAt: string;
}

export interface ChatMessageView {
  id: string;
  sender: ChatPerson & { staff: boolean };
  /** null once deleted. */
  body: string | null;
  deleted: boolean;
  editedAt: string | null;
  createdAt: string;
  mine: boolean;
  canEdit: boolean;
  canDelete: boolean;
  replyTo: { id: string; senderName: string; body: string | null } | null;
}

export interface ChatDetail extends ChatSummary {
  locked: boolean;
  canPost: boolean;
  /** Class teacher: may lock the chat and remove messages. */
  canModerate: boolean;
  blockedByMe: boolean;
  blockedByPeer: boolean;
  members: (ChatPerson & { staff: boolean })[];
}

export interface ChatPage {
  messages: ChatMessageView[];
  /** More older messages exist. */
  hasMore: boolean;
}

export interface ChatReportView {
  id: string;
  reason: string;
  createdAt: string;
  reporter: ChatPerson;
  message: { id: string; body: string | null; deleted: boolean; createdAt: string; sender: ChatPerson; chatType: ChatType; chatTitle: string };
}
