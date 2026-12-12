'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, Clock, CreditCard, RefreshCw, Sparkles, TicketPercent, XCircle } from 'lucide-react';
import { BILLING_PERIODS, PAID_PLANS, PAYMENT_PROVIDERS, monthlyPrice, orderAmountUzs, type BillingMe, type PaidPlan, type PaymentProvider } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { tashkentDate } from '@/components/gamification/rewards-board';
import { createOrderAction, quotePromoAction, startTrialAction } from '@/app/(student)/billing/actions';

export interface OrderStatus {
  id: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  planKey: string | null;
  months: number | null;
  amountUzs: number;
}

type Months = 1 | 3 | 12;
const sum = (n: number) => n.toLocaleString('ru-RU').replace(/ /g, ' ');

function ErrorNote({ code }: { code?: string }) {
  const { t } = useI18n();
  if (!code) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
      {(t.errors as Record<string, string>)[code] ?? t.errors.unknown}
    </p>
  );
}

function OrderCard({ order }: { order: OrderStatus }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const b = t.billing;
  const Icon = order.status === 'SUCCEEDED' ? CheckCircle2 : order.status === 'PENDING' ? Clock : XCircle;
  const tone = order.status === 'SUCCEEDED' ? 'text-success' : order.status === 'PENDING' ? 'text-warning' : 'text-danger';
  return (
    <Card data-testid="order-card" className="flex flex-wrap items-center gap-4">
      <Icon className={cn('size-8 shrink-0', tone)} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {b.order.title} · {sum(order.amountUzs)} {t.landing.pricing.currency}
        </p>
        <p className="text-sm text-ink-soft" role="status">
          {b.order[order.status]}
        </p>
      </div>
      {order.status === 'PENDING' && (
        <Button variant="secondary" size="sm" loading={pending} icon={<RefreshCw className="size-4" aria-hidden />} onClick={() => start(() => router.refresh())}>
          {b.order.refresh}
        </Button>
      )}
    </Card>
  );
}

export function BillingPanel({ me, order }: { me: BillingMe; order: OrderStatus | null }) {
  const { t } = useI18n();
  const b = t.billing;
  const p = t.landing.pricing;
  const router = useRouter();
  const [months, setMonths] = useState<Months>(1);
  const [plan, setPlan] = useState<PaidPlan>('PRO');
  const [provider, setProvider] = useState<PaymentProvider | null>(PAYMENT_PROVIDERS.find((k) => me.providers[k]) ?? null);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{ code: string; percentOff: number; plan: PaidPlan; months: Months } | null>(null);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const anyProvider = PAYMENT_PROVIDERS.some((k) => me.providers[k]);
  const promoValid = promo && promo.plan === plan && promo.months === months ? promo : null;
  const total = orderAmountUzs(plan, months, promoValid?.percentOff ?? 0);
  const full = orderAmountUzs(plan, months, 0);

  const run = (id: string, fn: () => Promise<void>) =>
    startTransition(async () => {
      setBusy(id);
      setError(undefined);
      setNotice(undefined);
      await fn();
      setBusy(null);
    });

  const applyPromo = () =>
    run('promo', async () => {
      const code = promoInput.trim().toUpperCase();
      if (!code) return;
      const r = await quotePromoAction(plan, months, code);
      if (!r.ok) {
        setPromo(null);
        setError(r.error);
      } else setPromo({ code, percentOff: r.percentOff, plan, months });
    });

  const pay = () =>
    run('pay', async () => {
      if (!provider) return;
      const r = await createOrderAction({ plan, months, provider, promoCode: promoValid?.code });
      if (!r.ok) return setError(r.error);
      setNotice(b.redirecting);
      window.location.assign(r.url);
    });

  const trial = () =>
    run('trial', async () => {
      const r = await startTrialAction();
      if (!r.ok) return setError(r.error);
      setNotice(b.trialStarted);
      router.refresh();
    });

  return (
    <div className="mt-6 space-y-5">
      {order && <OrderCard order={order} />}

      {/* Current plan */}
      <Card data-testid="current-plan" className="flex flex-wrap items-center gap-4">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
          <CreditCard className="size-6" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">{b.current}</p>
          <p className="font-display text-2xl font-extrabold">
            {p.plans[me.plan].name}{' '}
            <Badge tone={me.status === 'FREE' ? 'neutral' : me.status === 'TRIALING' ? 'warning' : 'success'} className="ml-1 align-middle">
              {b.status[me.status]}
            </Badge>
          </p>
          {me.periodEnd && <p className="text-sm text-ink-soft">{fmt(b.until, { date: tashkentDate(me.periodEnd) })}</p>}
        </div>
      </Card>

      {notice && (
        <p role="status" className="rounded-xl bg-success/10 px-4 py-2.5 text-sm font-medium text-success">
          {notice}
        </p>
      )}
      <ErrorNote code={error} />

      {me.trialAvailable && (
        <Card className="flex flex-wrap items-center gap-4 border-brand/30" data-testid="trial-card">
          <Sparkles className="size-8 shrink-0 text-violet" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{b.trialTitle}</p>
            <p className="text-sm text-ink-soft">{b.trialText}</p>
          </div>
          <Button onClick={trial} loading={busy === 'trial'} disabled={busy !== null}>
            {b.trialCta}
          </Button>
        </Card>
      )}

      {/* Plans */}
      <Card>
        <CardHeader
          title={b.choose}
          action={
            <div role="radiogroup" aria-label={b.choose} className="flex rounded-xl bg-surface-muted p-1 text-sm">
              {BILLING_PERIODS.map((per) => (
                <button
                  key={per.months}
                  role="radio"
                  aria-checked={months === per.months}
                  onClick={() => setMonths(per.months as Months)}
                  className={cn('rounded-lg px-3 py-1.5 font-medium transition-colors', months === per.months ? 'bg-surface-solid text-ink shadow-sm' : 'text-ink-soft hover:text-ink')}
                >
                  {p.periods[String(per.months) as '1' | '3' | '12']}
                  {per.discount > 0 && <span className="ml-1 text-xs text-success">−{Math.round(per.discount * 100)}%</span>}
                </button>
              ))}
            </div>
          }
        />
        <div role="radiogroup" aria-label={b.choose} className="mt-4 grid gap-3 md:grid-cols-3">
          {PAID_PLANS.map((k) => {
            const info = p.plans[k];
            const active = plan === k;
            return (
              <button
                key={k}
                role="radio"
                aria-checked={active}
                data-testid={`plan-${k}`}
                onClick={() => setPlan(k)}
                className={cn(
                  'rounded-2xl border p-4 text-left transition-all',
                  active ? 'border-brand bg-brand/5 ring-2 ring-brand/40' : 'border-line hover:border-line-strong',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-lg font-bold">{info.name}</p>
                  {k === 'PRO' && <Badge tone="brand">{p.popular}</Badge>}
                </div>
                <p className="text-xs text-ink-faint">{info.desc}</p>
                <p className="mt-3 font-display text-2xl font-extrabold">
                  {sum(monthlyPrice(k, months))} <span className="text-sm font-medium text-ink-soft">{p.currency} {p.perMonth}</span>
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
                  {info.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Promo */}
        <div className="mt-5 flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 space-y-1.5">
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <TicketPercent className="size-4" aria-hidden /> {b.promo}
            </span>
            <input
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder={b.promoPlaceholder}
              maxLength={40}
              data-testid="promo-input"
              className="h-11 w-full rounded-xl border border-line-strong bg-surface-solid/70 px-3.5 text-[15px] uppercase placeholder:normal-case placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <Button variant="secondary" onClick={applyPromo} loading={busy === 'promo'} disabled={busy !== null || !promoInput.trim()}>
            {b.apply}
          </Button>
        </div>
        {promoValid && <p className="mt-2 text-sm font-medium text-success">{fmt(b.promoApplied, { n: promoValid.percentOff })}</p>}

        {/* Provider + total */}
        <div className="mt-5">
          <p className="text-sm font-medium">{b.payWith}</p>
          <div role="radiogroup" aria-label={b.payWith} className="mt-2 flex flex-wrap gap-2">
            {PAYMENT_PROVIDERS.map((k) => {
              const enabled = me.providers[k];
              return (
                <button
                  key={k}
                  role="radio"
                  aria-checked={provider === k}
                  disabled={!enabled}
                  data-testid={`provider-${k}`}
                  onClick={() => setProvider(k)}
                  className={cn(
                    'flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50',
                    provider === k ? 'border-brand bg-brand/5 ring-2 ring-brand/40' : 'border-line',
                  )}
                >
                  {k === 'payme' ? 'Payme' : 'Click'}
                  {!enabled && <span className="text-xs font-normal text-ink-faint">· {b.soon}</span>}
                </button>
              );
            })}
          </div>
          {!anyProvider && <p className="mt-2 text-sm text-ink-soft" data-testid="providers-note">{b.providersNote}</p>}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div>
            <p className="text-sm text-ink-soft">
              {b.total} · {months === 1 ? b.forMonth : fmt(b.forMonths, { n: months })}
            </p>
            <p className="font-display text-2xl font-extrabold" data-testid="total">
              {promoValid && <span className="mr-2 text-base font-medium text-ink-faint line-through">{sum(full)}</span>}
              {sum(total)} {p.currency}
            </p>
          </div>
          <Button size="lg" onClick={pay} loading={busy === 'pay'} disabled={busy !== null || !provider} data-testid="pay">
            {fmt(b.pay, { sum: `${sum(total)} ${p.currency}` })}
          </Button>
        </div>
      </Card>

      {/* History */}
      <Card>
        <CardHeader title={b.history} />
        {me.payments.length === 0 ? (
          <p className="mt-3 text-sm text-ink-faint">{b.historyEmpty}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm" data-testid="history">
            {me.payments.map((pm) => (
              <li key={pm.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>
                  {tashkentDate(pm.createdAt)} · {pm.planKey ? (p.plans[pm.planKey as PaidPlan]?.name ?? pm.planKey) : '—'}
                  {pm.months ? ` · ${fmt(b.months, { n: pm.months })}` : ''}
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-semibold">
                    {sum(pm.amountUzs)} {p.currency}
                  </span>
                  <Badge tone={pm.status === 'SUCCEEDED' ? 'success' : pm.status === 'PENDING' ? 'warning' : 'neutral'}>{b.pstatus[pm.status]}</Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
