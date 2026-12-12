import type { Metadata } from 'next';
import type { ChatSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { ChatApp } from '@/components/chat/chat-app';

export const metadata: Metadata = { title: 'Messages' };

export default async function ChatPage() {
  const list = await apiFetch<ChatSummary[]>('/chat');
  return <ChatApp list={list} />;
}
