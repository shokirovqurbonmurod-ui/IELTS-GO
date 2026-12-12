'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, CircleDashed, Send, TriangleAlert, Webhook } from 'lucide-react';
import type { TelegramAdminStatus } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { tashkentDateTime } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { telegramWebhookAction } from '@/app/telegram-actions';

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <dt className="text-ink-soft">{k}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
    </div>
  );
}

/** System page: Telegram bot health and one-click webhook setup. */
export function TelegramAdmin({ initial }: { initial: TelegramAdminStatus }) {
  const { t } = useI18n();
  const x = t.telegram.admin;
  const [s, setS] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const hookOk = !!s.webhook && s.webhook.url === s.expectedWebhook;
  return (
    <Card className="md:col-span-2" data-testid="telegram-admin">
      <CardHeader title={x.title} subtitle={x.subtitle} icon={<Send className="size-4" aria-hidden />} />
      {!s.configured ? (
        <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink-soft" data-testid="telegram-off">
          <CircleDashed className="mr-1.5 inline size-4" aria-hidden />
          {x.notConfigured}
        </p>
      ) : (
        <>
          <dl className="divide-y divide-line">
            <Row k={x.bot} v={s.botUsername ? `@${s.botUsername}` : '—'} />
            <Row
              k={x.webhook}
              v={
                hookOk ? (
                  <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="size-4" aria-hidden /> {x.webhookOk}</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-warning"><TriangleAlert className="size-4" aria-hidden /> {x.webhookMissing}</span>
                )
              }
            />
            <Row k={x.expected} v={<span className="font-mono text-xs">{s.expectedWebhook}</span>} />
            {s.webhook?.lastError && <Row k={x.lastError} v={<span className="text-danger">{s.webhook.lastError}{s.webhook.lastErrorAt ? ` · ${tashkentDateTime(s.webhook.lastErrorAt)}` : ''}</span>} />}
            <Row k={x.pending} v={s.webhook?.pendingUpdates ?? '—'} />
            <Row k={x.users} v={s.linkedUsers} />
            <Row k={x.groups} v={s.linkedGroups} />
            <Row k={x.sentToday} v={s.sentToday} />
          </dl>
          {s.error && <p className="mt-2 text-sm text-danger">{s.error}</p>}
          <Button
            className="mt-4"
            size="sm"
            variant={hookOk ? 'secondary' : 'primary'}
            loading={pending}
            icon={<Webhook className="size-4" aria-hidden />}
            onClick={() =>
              start(async () => {
                setError(null);
                const r = await telegramWebhookAction();
                if (r.ok) setS(r.data);
                else setError(r.error);
              })
            }
            data-testid="telegram-webhook"
          >
            {hookOk ? x.resetWebhook : x.setWebhook}
          </Button>
        </>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{(t.errors as Record<string, string>)[error] ?? t.errors.unknown}</p>}
    </Card>
  );
}
