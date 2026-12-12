import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { AiConversationView, AiStatus } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { Chat } from '@/components/ai/chat';

export const metadata: Metadata = { title: 'AI teacher' };

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [conv, status] = await Promise.all([apiFetch<AiConversationView>(`/ai/conversations/${id}`), apiFetch<AiStatus>('/ai/status')]).catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  });
  return <Chat key={conv.id} conv={conv} initialStatus={status} />;
}
