'use client';

import { useEffect, useState, useTransition } from 'react';
import { BellOff, BellRing, CheckCircle2, ExternalLink, Link2Off, Send } from 'lucide-react';
import type { TelegramLinkCode, TelegramMe } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { tashkentDate } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { telegramLinkAction, telegramMeAction, telegramNotifyAction, telegramUnlinkAction } from '@/app/telegram-actions';

/** Settings card: connect a personal Telegram account for reminders and feedback. */
export function TelegramCard({ initial }: { initial: TelegramMe }) {
  const { t } = useI18n();
  const x = t.telegram;
  const [me, setMe] = useState(initial);
  const [code, setCode] = useState<TelegramLinkCode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // While a link code is waiting, check every few seconds whether the bot confirmed it.
  useEffect(() => {
    if (!code || me.linked) return;
    const until = new Date(code.expiresAt).getTime();
    const id = setInterval(async () => {
      if (Date.now() > until) {
        clearInterval(id);
        setCode(null);
        return;
      }
      const r = await telegramMeAction();
      if (r.ok && r.data.linked) {
        setMe(r.data);
        setCode(null);
      }
    }, 3000);
    return () => clearInterval(id);
  }, [code, me.linked]);

  const errText = (c: string) => (t.errors as Record<string, string>)[c] ?? t.errors.unknown;
  const act = (fn: () => Promise<{ ok: true; data: TelegramMe } | { ok: false; error: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) setMe(r.data);
      else setError(r.error);
    });

  return (
    <Card className="mt-6" data-testid="telegram-card">
      <CardHeader title={x.title} subtitle={x.subtitle} icon={<Send className="size-4" aria-hidden />} />
      {!me.configured ? (
        <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink-soft" data-testid="telegram-off">
          {x.notConfigured}
        </p>
      ) : me.linked ? (
        <div className="space-y-3" data-testid="telegram-linked">
          <p className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="size-5 text-success" aria-hidden />
            <span>
              {fmt(x.linkedAs, { name: me.linked.username ? `@${me.linked.username}` : (me.linked.firstName ?? 'Telegram') })}
              <span className="text-ink-faint"> · {tashkentDate(me.linked.linkedAt)}</span>
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              loading={pending}
              onClick={() => act(() => telegramNotifyAction(!me.linked!.notify))}
              icon={me.linked.notify ? <BellOff className="size-4" aria-hidden /> : <BellRing className="size-4" aria-hidden />}
              data-testid="telegram-notify"
            >
              {me.linked.notify ? x.pause : x.resume}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                if (window.confirm(x.confirmUnlink)) act(telegramUnlinkAction);
              }}
              icon={<Link2Off className="size-4" aria-hidden />}
              data-testid="telegram-unlink"
            >
              {x.unlink}
            </Button>
          </div>
          {!me.linked.notify && <p className="text-xs text-warning">{x.paused}</p>}
        </div>
      ) : code ? (
        <div className="space-y-3" data-testid="telegram-pending">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-soft">
            <li>{x.step1}</li>
            <li>{x.step2}</li>
          </ol>
          {code.url && (
            <a href={code.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#229ED9] px-4 text-sm font-semibold text-white shadow-md" data-testid="telegram-open">
              <Send className="size-4" aria-hidden /> {x.open} <ExternalLink className="size-3.5 opacity-80" aria-hidden />
            </a>
          )}
          <p className="text-xs text-ink-faint">
            {x.manual} <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono" data-testid="telegram-command">{code.command}</code>
            {code.botUsername ? ` → @${code.botUsername}` : ''}
          </p>
          <p className="flex items-center gap-2 text-xs text-ink-faint">
            <span className="size-2 animate-pulse rounded-full bg-brand" aria-hidden /> {x.waiting}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <ul className="space-y-1 text-sm text-ink-soft">
            <li>• {x.benefit1}</li>
            <li>• {x.benefit2}</li>
            <li>• {x.benefit3}</li>
          </ul>
          <Button
            loading={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const r = await telegramLinkAction();
                if (r.ok) {
                  setCode(r.data);
                  if (r.data.url) window.open(r.data.url, '_blank', 'noopener');
                } else setError(r.error);
              })
            }
            icon={<Send className="size-4" aria-hidden />}
            data-testid="telegram-connect"
          >
            {x.connect}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {errText(error)}
        </p>
      )}
    </Card>
  );
}
