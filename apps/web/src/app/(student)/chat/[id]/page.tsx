import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ChatDetail, ChatPage as Page, ChatSummary } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { ChatApp } from '@/components/chat/chat-app';

export const metadata: Metadata = { title: 'Messages' };

async function load(id: string) {
  try {
    return await Promise.all([apiFetch<ChatDetail>(`/chat/${id}`), apiFetch<Page>(`/chat/${id}/messages`)]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

export default async function ChatThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [list, thread] = await Promise.all([apiFetch<ChatSummary[]>('/chat'), load(id)]);
  if (!thread) notFound();
  return <ChatApp list={list} detail={thread[0]} page={thread[1]} />;
}
