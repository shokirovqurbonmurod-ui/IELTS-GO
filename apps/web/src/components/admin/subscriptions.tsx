'use client';

import { useState, useTransition } from 'react';
import { Gift, XCircle } from 'lucide-react';
import type { AdminSubscriptionRow } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { tashkentDate } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { selectClass } from './pager';
import { cancelSubscriptionAction, grantSubscriptionAction } from '@/app/(student)/admin/actions';

const errText = (t: ReturnType<typeof useI18n>['t'], code?: string) => (code ? ((t.errors as Record<string, string>)[code] ?? t.errors.unknown) : null);

export function GrantForm() {
  const { t } = useI18n();
  const x = t.adminx.subs;
  const plans = t.landing.pricing.plans;
  const [email, setEmail] = useState('');
  const [plan, setPlan] = useState<'BASIC' | 'PRO' | 'IELTS_PRO'>('PRO');
  const [months, setMonths] = useState('1');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <Card className="mt-6" data-testid="grant-form">
      <CardHeader title={x.grant} icon={<Gift className="size-5" aria-hidden />} subtitle={x.grantHint} />
      <form
        className="mt-4 grid gap-3 md:grid-cols-[2fr_1fr_1fr] md:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            setError(undefined);
            setNotice(undefined);
            const r = await grantSubscriptionAction({ email: email.trim(), plan, months: Number(months), note: note.trim() || undefined });
            if (!r.ok) return setError(r.error);
            setNotice(fmt(x.granted, { date: tashkentDate(r.periodEnd) }));
            setEmail('');
            setNote('');
          });
        }}
      >
        <Field label={x.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label className="space-y-1.5">
          <span className="block text-sm font-medium">{x.plan}</span>
          <select value={plan} onChange={(e) => setPlan(e.target.value as typeof plan)} className={`${selectClass} h-11 w-full`}>
            {(['BASIC', 'PRO', 'IELTS_PRO'] as const).map((k) => (
              <option key={k} value={k}>
                {plans[k].name}
              </option>
            ))}
          </select>
        </label>
        <Field label={x.months} type="number" min={1} max={24} value={months} onChange={(e) => setMonths(e.target.value)} required />
        <div className="md:col-span-2">
          <Field label={x.note} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
        </div>
        <Button type="submit" loading={pending} icon={<Gift className="size-4" aria-hidden />}>
          {x.grantCta}
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
          {errText(t, error)}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-3 rounded-xl bg-success/10 px-4 py-2.5 text-sm font-medium text-success">
          {notice}
        </p>
      )}
    </Card>
  );
}

export function SubscriptionRowItem({ s }: { s: AdminSubscriptionRow }) {
  const { t } = useI18n();
  const x = t.adminx.subs;
  const plans = t.landing.pricing.plans as Record<string, { name: string }>;
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const st = (x.status as Record<string, string>)[s.status] ?? s.status;
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3" data-testid="sub-row" data-email={s.email}>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{s.fullName || s.email}</p>
        <p className="truncate text-xs text-ink-soft">{s.email}</p>
        <p className="text-[11px] text-ink-faint">{fmt(x.period, { start: tashkentDate(s.start), end: tashkentDate(s.end) })}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="brand">{plans[s.plan]?.name ?? s.plan}</Badge>
        <Badge tone={s.current ? (s.status === 'TRIALING' ? 'warning' : 'success') : 'neutral'}>{s.current ? st : `${st} · ${x.ended}`}</Badge>
        {s.provider && <span className="text-xs capitalize text-ink-faint">{s.provider}</span>}
      </div>
      {s.current && (
        <Button
          size="sm"
          variant="ghost"
          className="text-danger hover:text-danger"
          loading={pending}
          icon={<XCircle className="size-4" aria-hidden />}
          onClick={() => {
            if (!window.confirm(x.confirmCancel)) return;
            start(async () => {
              const r = await cancelSubscriptionAction(s.id);
              if (!r.ok) setError(r.error);
            });
          }}
        >
          {x.cancel}
        </Button>
      )}
      {error && (
        <p role="alert" className="w-full text-sm text-danger">
          {errText(t, error)}
        </p>
      )}
    </li>
  );
}
