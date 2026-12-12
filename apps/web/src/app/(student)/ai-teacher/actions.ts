'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { AI_AGENTS, aiMessageSchema, type AiAgentKey, type AiConversationSummary, type AiReply } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Fail = { ok: false; error: string };
const UUID = /^[0-9a-f-]{36}$/i;
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

export async function startChatAction(agent: AiAgentKey): Promise<Fail | undefined> {
  if (!AI_AGENTS.includes(agent)) return { ok: false, error: 'unknown' };
  let id: string;
  try {
    id = (await apiFetch<AiConversationSummary>('/ai/conversations', { method: 'POST', body: { agent } })).id;
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
  redirect(`/ai-teacher/${id}`);
}

export async function sendChatAction(id: string, content: string): Promise<{ ok: true; data: AiReply } | Fail> {
  const parsed = aiMessageSchema.safeParse({ content });
  if (!UUID.test(id)) return { ok: false, error: 'ai.notFound' };
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  try {
    return { ok: true, data: await apiFetch<AiReply>(`/ai/conversations/${id}/messages`, { method: 'POST', body: parsed.data }) };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function deleteChatAction(id: string): Promise<Fail | undefined> {
  if (!UUID.test(id)) return { ok: false, error: 'ai.notFound' };
  try {
    await apiFetch(`/ai/conversations/${id}`, { method: 'DELETE' });
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
  revalidatePath('/ai-teacher');
  redirect('/ai-teacher');
}
