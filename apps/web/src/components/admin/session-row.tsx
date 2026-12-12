'use client';

import { useState, useTransition } from 'react';
import { LogOut, Monitor, Smartphone } from 'lucide-react';
import type { AdminSessionRow } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { revokeSessionAction } from '@/app/(student)/admin/actions';

/** "Chrome · Windows" from a user-agent string (best effort, display only). */
function device(ua: string | null) {
  if (!ua) return null;
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : null;
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null;
  return [browser, os].filter(Boolean).join(' · ') || null;
}

export function SessionRow({ s, isMe }: { s: AdminSessionRow; isMe: boolean }) {
  const { t } = useI18n();
  const x = t.adminx.sessions;
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const mobile = /Android|iPhone|iPad/.test(s.userAgent ?? '');
  const Icon = mobile ? Smartphone : Monitor;
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3" data-testid="session-row" data-email={s.email}>
      <Icon className="size-5 shrink-0 text-ink-faint" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {s.fullName || s.email} {isMe && <span className="text-xs text-ink-faint">({t.admin.users.you})</span>}
        </p>
        <p className="truncate text-xs text-ink-soft">
          {s.email} · {device(s.userAgent) ?? x.unknown}
          {s.ip ? ` · ${s.ip}` : ''}
        </p>
        <p className="text-[11px] text-ink-faint">{fmt(x.since, { date: tashkentDateTime(s.createdAt) })}</p>
      </div>
      {!isMe && !done && (
        <Button
          variant="ghost"
          size="sm"
          className="text-danger hover:text-danger"
          loading={pending}
          icon={<LogOut className="size-4" aria-hidden />}
          onClick={() => {
            if (!window.confirm(fmt(x.confirm, { name: s.fullName || s.email }))) return;
            start(async () => {
              setError(undefined);
              const r = await revokeSessionAction(s.familyId);
              if (!r.ok) setError(r.error);
              else setDone(true);
            });
          }}
        >
          {x.revoke}
        </Button>
      )}
      {error && (
        <p role="alert" className="w-full rounded-lg bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}
    </li>
  );
}
