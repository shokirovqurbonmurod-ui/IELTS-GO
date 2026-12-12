'use client';

import { useEffect, useState, useTransition } from 'react';
import { CheckCircle2, Copy, ExternalLink, Link2Off, Megaphone, Send } from 'lucide-react';
import type { ClassTelegramStatus, TelegramLinkCode } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { tashkentDate } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  classTelegramAction, classTelegramAnnounceAction, classTelegramCodeAction, classTelegramUnlinkAction,
} from '@/app/telegram-actions';

/** Mentor: link the class to a Telegram group, post announcements there. */
export function ClassTelegram({ classId }: { classId: string }) {
  const { t } = useI18n();
  const x = t.telegram.group;
  const [status, setStatus] = useState<ClassTelegramStatus | null>(null);
  const [code, setCode] = useState<TelegramLinkCode | null>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const errText = (c: string) => (t.errors as Record<string, string>)[c] ?? t.errors.unknown;

  useEffect(() => {
    let alive = true;
    classTelegramAction(classId).then((r) => {
      if (!alive) return;
      if (r.ok) setStatus(r.data);
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, [classId]);

  // Waiting for "/link CODE" in the group.
  useEffect(() => {
    if (!code) return;
    const until = new Date(code.expiresAt).getTime();
    const id = setInterval(async () => {
      if (Date.now() > until) {
        clearInterval(id);
        setCode(null);
        return;
      }
      const r = await classTelegramAction(classId);
      if (r.ok && r.data.group) {
        setStatus(r.data);
        setCode(null);
      }
    }, 3000);
    return () => clearInterval(id);
  }, [code, classId]);

  if (!status) return <Card><p className="text-sm text-ink-faint">{error ? errText(error) : '…'}</p></Card>;

  return (
    <Card data-testid="class-telegram">
      <CardHeader title={x.title} subtitle={x.subtitle} icon={<Send className="size-4" aria-hidden />} />
      {!status.configured ? (
        <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink-soft" data-testid="telegram-off">{t.telegram.notConfigured}</p>
      ) : status.group ? (
        <div className="space-y-4" data-testid="group-linked">
          <p className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="size-5 text-success" aria-hidden />
            {fmt(x.linked, { title: status.group.title })}
            <span className="text-ink-faint">· {tashkentDate(status.group.linkedAt)}</span>
          </p>
          <p className="text-xs text-ink-faint">{x.auto}</p>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                setError(null);
                setNote(null);
                const r = await classTelegramAnnounceAction(classId, text);
                if (!r.ok) return setError(r.error);
                setText('');
                setNote(x.sent);
              });
            }}
          >
            <label className="block text-sm font-medium" htmlFor="tg-announce">{x.announce}</label>
            <textarea
              id="tg-announce"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1500}
              rows={3}
              placeholder={x.announcePh}
              className="w-full rounded-xl border border-line bg-surface-solid px-3 py-2 text-sm outline-none focus:border-brand/60"
              data-testid="announce-text"
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" type="submit" loading={pending} disabled={!text.trim()} icon={<Megaphone className="size-4" aria-hidden />} data-testid="announce-send">
                {x.send}
              </Button>
              <Button
                size="sm"
                type="button"
                variant="ghost"
                disabled={pending}
                icon={<Link2Off className="size-4" aria-hidden />}
                onClick={() => {
                  if (!window.confirm(x.confirmUnlink)) return;
                  start(async () => {
                    const r = await classTelegramUnlinkAction(classId);
                    if (r.ok) setStatus(r.data);
                    else setError(r.error);
                  });
                }}
                data-testid="group-unlink"
              >
                {x.unlink}
              </Button>
            </div>
            {note && <p className="text-sm text-success" role="status">{note}</p>}
          </form>
        </div>
      ) : code ? (
        <div className="space-y-3" data-testid="group-pending">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink-soft">
            <li>{fmt(x.step1, { bot: code.botUsername ? `@${code.botUsername}` : 'bot' })}</li>
            <li>{x.step2}</li>
          </ol>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-xl bg-surface-muted px-3 py-2 font-mono text-sm font-semibold" data-testid="group-command">{code.command}</code>
            <Button size="sm" variant="secondary" icon={<Copy className="size-4" aria-hidden />} onClick={() => navigator.clipboard?.writeText(code.command).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)))}>
              {copied ? t.classes.mentor.copied : t.classes.mentor.copy}
            </Button>
            {code.url && (
              <a href={code.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#229ED9] px-3 text-sm font-semibold text-white">
                {x.addBot} <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
          <p className="flex items-center gap-2 text-xs text-ink-faint">
            <span className="size-2 animate-pulse rounded-full bg-brand" aria-hidden /> {x.waiting}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-ink-soft">{x.why}</p>
          <Button
            loading={pending}
            icon={<Send className="size-4" aria-hidden />}
            onClick={() =>
              start(async () => {
                setError(null);
                const r = await classTelegramCodeAction(classId);
                if (r.ok) setCode(r.data);
                else setError(r.error);
              })
            }
            data-testid="group-connect"
          >
            {x.connect}
          </Button>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{errText(error)}</p>}
    </Card>
  );
}
