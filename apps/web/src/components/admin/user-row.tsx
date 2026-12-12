'use client';

import { useState, useTransition } from 'react';
import { Ban, KeyRound, RotateCcw } from 'lucide-react';
import { withinPermissions, type AdminUserRow } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { tashkentDate } from '@/lib/format';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { setUserRolesAction, setUserStatusAction } from '@/app/(student)/admin/actions';

export function UserRowItem({
  row,
  isMe,
  canEditRoles,
  roles,
  myPermissions,
}: {
  row: AdminUserRow;
  isMe: boolean;
  canEditRoles: boolean;
  roles: { name: string; permissions: string[] }[];
  myPermissions: string[];
}) {
  const { t } = useI18n();
  const u = t.admin.users;
  const names = t.admin.roles.names as Record<string, string>;
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<string[]>(row.roles);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();
  const plans = t.landing.pricing.plans as Record<string, { name: string }>;

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(undefined);
      setNotice(undefined);
      const r = await fn();
      if (!r.ok) setError(r.error);
      else {
        setNotice(u.saved);
        after?.();
      }
    });

  const suspended = row.status === 'SUSPENDED';
  return (
    <li className="px-4 py-3" data-testid="user-row" data-email={row.email}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">
            {row.fullName || '—'} {isMe && <span className="text-xs text-ink-faint">({u.you})</span>}
          </p>
          <p className="truncate text-xs text-ink-soft">{row.email}</p>
          <p className="mt-0.5 text-[11px] text-ink-faint">
            {fmt(u.joined, { date: tashkentDate(row.createdAt) })} · {row.lastLoginAt ? fmt(u.lastLogin, { date: tashkentDate(row.lastLoginAt) }) : u.never}
            {' · '}
            {fmt(u.xp, { n: row.xp })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {row.level && <Badge>{row.level}</Badge>}
          <Badge tone={row.plan === 'FREE' ? 'neutral' : 'brand'}>{plans[row.plan]?.name ?? row.plan}</Badge>
          {row.roles.map((r) => (
            <Badge key={r} tone={r === 'STUDENT' ? 'neutral' : 'warning'}>
              {names[r] ?? r}
            </Badge>
          ))}
          <Badge tone={suspended ? 'warning' : 'success'}>{u.status[row.status]}</Badge>
        </div>
        {!isMe && (
          <div className="flex gap-1.5">
            {canEditRoles && (
              <Button variant="secondary" size="sm" icon={<KeyRound className="size-4" aria-hidden />} onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
                {u.editRoles}
              </Button>
            )}
            <Button
              variant={suspended ? 'secondary' : 'ghost'}
              size="sm"
              loading={pending && !editing}
              icon={suspended ? <RotateCcw className="size-4" aria-hidden /> : <Ban className="size-4" aria-hidden />}
              className={cn(!suspended && 'text-danger hover:text-danger')}
              onClick={() => {
                if (!suspended && !window.confirm(fmt(u.confirmSuspend, { name: row.fullName || row.email }))) return;
                act(() => setUserStatusAction(row.id, suspended ? 'ACTIVE' : 'SUSPENDED'));
              }}
            >
              {suspended ? u.activate : u.suspend}
            </Button>
          </div>
        )}
      </div>

      {editing && (
        <fieldset className="mt-3 rounded-xl border border-line p-3" data-testid="role-editor">
          <legend className="px-1 text-xs font-semibold text-ink-soft">{u.editRoles}</legend>
          <div className="flex flex-wrap gap-2">
            {roles.map((r) => {
              const allowed = withinPermissions(myPermissions, r.permissions);
              const on = picked.includes(r.name);
              return (
                <label
                  key={r.name}
                  title={allowed ? undefined : t.admin.roles.notYours}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm',
                    on ? 'border-brand bg-brand/5' : 'border-line',
                    !allowed && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!allowed}
                    onChange={() => setPicked((p) => (on ? p.filter((x) => x !== r.name) : [...p, r.name]))}
                    className="accent-[var(--brand)]"
                  />
                  {names[r.name] ?? r.name}
                </label>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" loading={pending} disabled={picked.length === 0} onClick={() => act(() => setUserRolesAction(row.id, picked), () => setEditing(false))}>
              {u.save}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => (setEditing(false), setPicked(row.roles))}>
              {u.cancel}
            </Button>
          </div>
        </fieldset>
      )}
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
        </p>
      )}
      {notice && !error && (
        <p role="status" className="mt-2 text-sm text-success">
          {notice}
        </p>
      )}
    </li>
  );
}
