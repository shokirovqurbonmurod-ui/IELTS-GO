'use client';

import { useState, useTransition } from 'react';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { PERMISSION_GROUPS, ROLE_NAME_RE, withinPermissions, type AdminRole, type PermissionKey } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { deleteRoleAction, saveRoleAction } from '@/app/(student)/admin/actions';

type Draft = { id: string | null; name: string; description: string; permissions: PermissionKey[] };

export function RoleBuilder({ roles, myPermissions, canManage }: { roles: AdminRole[]; myPermissions: string[]; canManage: boolean }) {
  const { t } = useI18n();
  const r = t.admin.roles;
  const names = r.names as Record<string, string>;
  const perm = r.perm as Record<string, string>;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(undefined);
      const res = await fn();
      if (!res.ok) setError(res.error);
      else after?.();
    });

  const toggle = (p: PermissionKey) =>
    setDraft((d) => d && { ...d, permissions: d.permissions.includes(p) ? d.permissions.filter((x) => x !== p) : [...d.permissions, p] });

  const nameOk = draft ? ROLE_NAME_RE.test(draft.name.trim().toUpperCase()) : false;
  const errorText = error ? ((t.errors as Record<string, string>)[error] ?? t.errors.unknown) : null;

  return (
    <div className="mt-6 space-y-4">
      {canManage && !draft && (
        <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => (setError(undefined), setDraft({ id: null, name: '', description: '', permissions: [] }))}>
          {r.create}
        </Button>
      )}

      {draft && (
        <Card data-testid="role-form">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act(
                () => saveRoleAction(draft.id, { name: draft.name.trim().toUpperCase(), description: draft.description.trim() || null, permissions: draft.permissions }),
                () => setDraft(null),
              );
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 md:grid-cols-2">
              <Field
                label={r.name}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                placeholder={r.nameHint}
                required
                maxLength={50}
                error={draft.name && !nameOk ? t.errors['role.badName'] : undefined}
              />
              <Field label={r.description} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} maxLength={200} />
            </div>
            <div>
              <p className="text-sm font-medium">{r.permissions}</p>
              <div className="mt-2 grid gap-3 md:grid-cols-2">
                {PERMISSION_GROUPS.map((g) => (
                  <fieldset key={g.key} className="rounded-xl border border-line p-3">
                    <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">{r.groups[g.key]}</legend>
                    <div className="space-y-1.5">
                      {g.permissions.map((p) => {
                        const mine = myPermissions.includes(p);
                        return (
                          <label key={p} className={cn('flex items-center gap-2 text-sm', mine ? 'cursor-pointer' : 'cursor-not-allowed opacity-50')} title={mine ? p : r.notYours}>
                            <input type="checkbox" checked={draft.permissions.includes(p)} disabled={!mine} onChange={() => toggle(p)} className="accent-[var(--brand)]" data-perm={p} />
                            {perm[p] ?? p}
                            {!mine && <Lock className="size-3.5" aria-label={r.notYours} />}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            </div>
            {errorText && (
              <p role="alert" className="rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
                {errorText}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="submit" loading={pending} disabled={!nameOk || draft.permissions.length === 0}>
                {r.save}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                {r.cancel}
              </Button>
            </div>
          </form>
        </Card>
      )}
      {errorText && !draft && (
        <p role="alert" className="rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
          {errorText}
        </p>
      )}

      <ul className="grid gap-3 md:grid-cols-2" data-testid="role-list">
        {roles.map((role) => {
          const editable = canManage && !role.system && withinPermissions(myPermissions, role.permissions);
          return (
            <li key={role.id}>
              <Card className="h-full" data-role={role.name}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold">{names[role.name] ?? role.name}</p>
                    <p className="font-mono text-[11px] text-ink-faint">{role.name}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {role.system && <Badge>{r.system}</Badge>}
                    <Badge tone="brand">{fmt(r.users, { n: role.userCount })}</Badge>
                  </div>
                </div>
                {role.description && <p className="mt-1 text-sm text-ink-soft">{role.description}</p>}
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {role.permissions.map((p) => (
                    <li key={p} className="rounded-md bg-surface-muted px-2 py-0.5 text-xs text-ink-soft">
                      {perm[p] ?? p}
                    </li>
                  ))}
                </ul>
                {editable && (
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Pencil className="size-4" aria-hidden />}
                      onClick={() => (setError(undefined), setDraft({ id: role.id, name: role.name, description: role.description ?? '', permissions: role.permissions }))}
                    >
                      {r.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:text-danger"
                      icon={<Trash2 className="size-4" aria-hidden />}
                      onClick={() => {
                        if (window.confirm(fmt(r.confirmDelete, { name: role.name }))) act(() => deleteRoleAction(role.id));
                      }}
                    >
                      {r.delete}
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
