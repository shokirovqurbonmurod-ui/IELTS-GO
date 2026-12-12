'use client';

import { useState, useTransition } from 'react';
import { ArrowRight } from 'lucide-react';
import type { AiAgentKey } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { startChatAction } from '@/app/(student)/ai-teacher/actions';
import { AGENT_LOOK } from './agents';

export function StartAgent({ agent }: { agent: AiAgentKey }) {
  const { t } = useI18n();
  const a = t.ai.agents[agent];
  const { icon: Icon, tone } = AGENT_LOOK[agent];
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      data-testid="agent"
      data-agent={agent}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await startChatAction(agent);
          if (r && !r.ok) setError(r.error);
        })
      }
      className="glass group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-line p-5 text-left transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg disabled:opacity-70"
    >
      <span className={cn('grid size-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md', tone)}>
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="mt-4 font-display text-lg font-semibold">{a.name}</span>
      <span className="mt-1 text-sm text-ink-soft">{a.text}</span>
      <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand">
        {pending ? t.ai.opening : t.ai.start} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      {error && (
        <span role="alert" className="mt-2 text-sm font-medium text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </span>
      )}
    </button>
  );
}
