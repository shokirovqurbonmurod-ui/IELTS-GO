'use client';

import { useState, useTransition } from 'react';
import { TicketPercent } from 'lucide-react';
import type { AdminPromo } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { tashkentDate } from '@/components/gamification/rewards-board';
import { createPromoAction, togglePromoAction } from '@/app/(student)/admin/promo-codes/actions';

export function PromoAdmin({ promos }: { promos: AdminPromo[] }) {
  const { t } = useI18n();
  const a = t.billing.admin;
  const [code, setCode] = useState('');
  const [percent, setPercent] = useState('10');
  const [maxUses, setMaxUses] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const run = (id: string, fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      setBusy(id);
      setError(undefined);
      const r = await fn();
      if (!r.ok) setError(r.error);
      else after?.();
      setBusy(null);
    });

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    run(
      'create',
      () =>
        createPromoAction({
          code: code.trim().toUpperCase(),
          percentOff: Number(percent),
          maxUses: maxUses ? Number(maxUses) : null,
          // End of the chosen day in Tashkent (UTC+5).
          validUntil: validUntil ? new Date(`${validUntil}T23:59:59+05:00`).toISOString() : null,
        }),
      () => {
        setCode('');
        setMaxUses('');
        setValidUntil('');
      },
    );
  };

  return (
    <div className="mt-6 space-y-5">
      <Card>
        <form onSubmit={create} className="grid gap-3 md:grid-cols-4 md:items-end">
          <Field label={a.code} value={code} onChange={(e) => setCode(e.target.value)} required minLength={3} maxLength={40} pattern="[A-Za-z0-9_\-]{3,40}" className="uppercase" />
          <Field label={a.percent} type="number" min={1} max={90} value={percent} onChange={(e) => setPercent(e.target.value)} required />
          <Field label={a.maxUses} type="number" min={1} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
          <Field label={a.validUntil} type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
          <div className="md:col-span-4">
            <Button type="submit" loading={busy === 'create'} disabled={busy !== null} icon={<TicketPercent className="size-4" aria-hidden />}>
              {a.create}
            </Button>
          </div>
        </form>
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
            {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
          </p>
        )}
      </Card>

      <Card>
        {promos.length === 0 ? (
          <p className="text-sm text-ink-faint">{a.none}</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="promo-list">
            {promos.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-mono font-bold">{p.code}</p>
                  <p className="text-xs text-ink-soft">
                    −{p.percentOff}% · {fmt(a.used, { n: p.usedCount })} / {p.maxUses ?? a.unlimited}
                    {p.validUntil ? ` · ${tashkentDate(p.validUntil)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={p.isActive ? 'success' : 'neutral'}>{p.isActive ? a.active : a.inactive}</Badge>
                  <Button variant="secondary" size="sm" loading={busy === p.id} disabled={busy !== null} onClick={() => run(p.id, () => togglePromoAction(p.id))}>
                    {a.toggle}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
