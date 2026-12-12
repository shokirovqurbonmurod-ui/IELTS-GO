'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import type { NotificationsResponse } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { tashkentDateTime } from '@/lib/format';
import { notificationsAction, readNotificationsAction } from '@/app/actions';

export function NotificationBell() {
  const { t } = useI18n();
  const n = t.notifications;
  const [data, setData] = useState<NotificationsResponse | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    notificationsAction().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const unread = data?.unread ?? 0;
  const readAll = async () => {
    await readNotificationsAction();
    setData((d) => d && { unread: 0, items: d.items.map((i) => ({ ...i, read: true })) });
  };

  return (
    <div className="relative" ref={box}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted hover:text-ink"
        aria-label={unread ? `${n.title} (${unread})` : n.title}
        aria-expanded={open}
        title={n.title}
        data-testid="bell"
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white" data-testid="bell-count">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="glass absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line p-2 shadow-xl" role="dialog" aria-label={n.title} data-testid="bell-panel">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="text-sm font-semibold">{n.title}</p>
            {unread > 0 && (
              <button onClick={readAll} className="text-xs font-medium text-brand hover:underline">
                {n.readAll}
              </button>
            )}
          </div>
          {!data || data.items.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-ink-faint">{n.empty}</p>
          ) : (
            <ul className="max-h-96 space-y-1 overflow-y-auto">
              {data.items.map((i) => {
                const body = (
                  <>
                    <span className="flex items-start gap-2">
                      {!i.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" aria-hidden />}
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{i.title}</span>
                        <span className="block whitespace-pre-line text-xs text-ink-soft">{i.body}</span>
                        <span className="mt-0.5 block text-[10px] text-ink-faint">{tashkentDateTime(i.createdAt)}</span>
                      </span>
                    </span>
                  </>
                );
                const cls = cn('block rounded-xl px-2 py-2', !i.read && 'bg-brand/5');
                return (
                  <li key={i.id}>
                    {i.link && i.link.startsWith('/') ? (
                      <Link href={i.link} className={cn(cls, 'hover:bg-surface-muted')} onClick={() => setOpen(false)}>
                        {body}
                      </Link>
                    ) : (
                      <div className={cls}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
