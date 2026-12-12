import type { Metadata } from 'next';
import Link from 'next/link';
import { Info, MessagesSquare, Mic } from 'lucide-react';
import { AI_AGENTS, type AiConversationSummary, type AiStatus } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { tashkentDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { StartAgent } from '@/components/ai/start-agent';
import { AiStatusBar } from '@/components/ai/ai-status';
import { AGENT_LOOK } from '@/components/ai/agents';

export const metadata: Metadata = { title: 'AI teacher' };

export default async function AiTeacherPage() {
  const [{ t }, status, chats] = await Promise.all([getDictionary(), apiFetch<AiStatus>('/ai/status'), apiFetch<AiConversationSummary[]>('/ai/conversations')]);
  const a = t.ai;
  return (
    <div className="mx-auto max-w-6xl">
      <section className="glass relative overflow-hidden rounded-3xl border border-line p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-violet-500/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-10 size-60 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold tracking-tight">{a.title}</h1>
            <p className="mt-1 text-sm text-ink-soft">{a.subtitle}</p>
          </div>
          <AiStatusBar status={status} t={t} />
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <h2 className="font-display text-lg font-semibold">{a.choose}</h2>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {AI_AGENTS.map((ag) => (
              <li key={ag}>
                <StartAgent agent={ag} />
              </li>
            ))}
          </ul>
          <Link href="/speaking" className="glass mt-4 flex items-center gap-4 rounded-3xl border border-line p-5 transition-colors hover:border-brand/40">
            <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white">
              <Mic className="size-6" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block font-display font-semibold">{t.speaking.title}</span>
              <span className="block text-sm text-ink-soft">{a.studioLink}</span>
            </span>
          </Link>
        </div>
        <aside className="glass h-fit rounded-3xl border border-line p-5">
          <h2 className="flex items-center gap-2 font-display font-semibold">
            <MessagesSquare className="size-4 text-brand" aria-hidden /> {a.history}
          </h2>
          {chats.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">{a.noHistory}</p>
          ) : (
            <ul className="mt-3 space-y-1" data-testid="chat-list">
              {chats.map((c) => {
                const { icon: Icon, tone } = AGENT_LOOK[c.agent];
                return (
                  <li key={c.id}>
                    <Link href={`/ai-teacher/${c.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-muted">
                      <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white', tone)}>
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{c.title ?? a.agents[c.agent].name}</span>
                        <span className="block text-xs text-ink-faint">{tashkentDateTime(c.updatedAt)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-4 flex gap-2 text-xs text-ink-faint">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {a.privacy}
          </p>
        </aside>
      </div>
    </div>
  );
}
