'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft, Send, Trash2, Volume2 } from 'lucide-react';
import { AI_MESSAGE_MAX, type AiChatMessage, type AiConversationView, type AiStatus } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { deleteChatAction, sendChatAction } from '@/app/(student)/ai-teacher/actions';
import { speakLines, stopSpeaking, useSpeechSupported } from '@/components/learning/speech';
import { AGENT_LOOK } from './agents';
import { RichText } from './rich-text';

export function Chat({ conv, initialStatus }: { conv: AiConversationView; initialStatus: AiStatus }) {
  const { t } = useI18n();
  const a = t.ai;
  const agent = a.agents[conv.agent];
  const { icon: Icon, tone } = AGENT_LOOK[conv.agent];
  const [items, setItems] = useState<AiChatMessage[]>(conv.items);
  const [status, setStatus] = useState(initialStatus);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const left = Math.max(0, status.limit - status.used);
  const canSend = status.available && left > 0;
  // Read aloud only for the English conversation partner (other teachers answer in your language).
  const voice = useSpeechSupported() && conv.agent === 'SPEAKING_COACH';

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [items.length, pending]);
  useEffect(() => () => stopSpeaking(), []);

  const send = (content: string) => {
    const msg = content.trim();
    if (!msg || pending) return;
    setError(undefined);
    const temp: AiChatMessage = { id: `tmp-${++seq.current}`, role: 'USER', content: msg, createdAt: '' };
    setItems((x) => [...x, temp]);
    setText('');
    start(async () => {
      const r = await sendChatAction(conv.id, msg);
      if (r.ok) {
        setItems((x) => [...x, r.data.message]);
        setStatus(r.data.status);
      } else {
        setItems((x) => x.filter((m) => m.id !== temp.id));
        setText(msg);
        setError(r.error);
      }
    });
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] max-w-3xl flex-col" data-testid="chat">
      <header className="glass flex items-center gap-3 rounded-2xl border border-line px-3 py-2.5">
        <Link href="/ai-teacher" aria-label={a.back} className="grid size-9 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted">
          <ArrowLeft className="size-5" />
        </Link>
        <span className={cn('grid size-10 place-items-center rounded-xl bg-gradient-to-br text-white', tone)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display font-semibold">{agent.name}</p>
          <p className="truncate text-xs text-ink-soft" data-testid="chat-quota">
            {status.available ? fmt(a.quota, { left, limit: status.limit }) : a.offline}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label={a.delete}
          icon={<Trash2 className="size-4" aria-hidden />}
          onClick={() => window.confirm(a.deleteConfirm) && start(async () => void (await deleteChatAction(conv.id)))}
        />
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-1 py-5" aria-live="polite">
        {items.length === 0 && (
          <div className="mx-auto max-w-md text-center" data-testid="chat-empty">
            <span className={cn('mx-auto grid size-16 place-items-center rounded-3xl bg-gradient-to-br text-white shadow-lg', tone)}>
              <Icon className="size-8" aria-hidden />
            </span>
            <p className="mt-4 font-display text-lg font-semibold">{agent.hello}</p>
            <p className="mt-1 text-sm text-ink-soft">{agent.text}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {agent.starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={!canSend || pending}
                  onClick={() => send(s)}
                  data-testid="starter"
                  className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm hover:border-brand/50 disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {items.map((m) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('flex', m.role === 'USER' ? 'justify-end' : 'justify-start')}>
            <div
              data-testid={m.role === 'USER' ? 'msg-user' : 'msg-ai'}
              className={cn(
                'max-w-[85%] rounded-3xl px-4 py-3 text-[15px]',
                m.role === 'USER' ? 'rounded-br-lg bg-brand text-white' : 'glass rounded-bl-lg border border-line',
              )}
            >
              {m.role === 'USER' ? <p className="whitespace-pre-wrap">{m.content}</p> : <RichText text={m.content} />}
              {m.role === 'ASSISTANT' && voice && (
                <button type="button" onClick={() => speakLines([{ text: m.content.replace(/[*`#✎]/g, '') }])} className="mt-2 inline-flex items-center gap-1 text-xs text-ink-faint hover:text-brand">
                  <Volume2 className="size-3.5" aria-hidden /> {a.listen}
                </button>
              )}
            </div>
          </motion.div>
        ))}
        {pending && (
          <div className="flex" data-testid="typing">
            <div className="glass flex gap-1 rounded-3xl rounded-bl-lg border border-line px-4 py-4">
              {[0, 1, 2].map((i) => (
                <motion.span key={i} className="size-2 rounded-full bg-ink-faint" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} />
              ))}
            </div>
          </div>
        )}
        <div ref={end} />
      </div>

      {error && (
        <p role="alert" className="mb-2 rounded-xl bg-danger/10 px-4 py-2 text-sm font-medium text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}
      {!status.available ? (
        <p className="rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm" data-testid="ai-unavailable">{a.unavailable}</p>
      ) : left === 0 ? (
        <p className="rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm" data-testid="ai-limit">
          {a.limitReached} <Link href="/billing" className="font-semibold text-brand underline">{a.upgrade}</Link>
        </p>
      ) : (
        <form
          className="glass flex items-end gap-2 rounded-3xl border border-line p-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
            rows={1}
            maxLength={AI_MESSAGE_MAX}
            placeholder={a.placeholder}
            aria-label={a.placeholder}
            name="message"
            className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] outline-none field-sizing-content"
          />
          <Button type="submit" aria-label={a.send} disabled={!text.trim() || pending} icon={<Send className="size-4" aria-hidden />} className="shrink-0 rounded-2xl" data-testid="send" />
        </form>
      )}
      <p className="mt-2 text-center text-[11px] text-ink-faint">{a.disclaimer}</p>
    </div>
  );
}
