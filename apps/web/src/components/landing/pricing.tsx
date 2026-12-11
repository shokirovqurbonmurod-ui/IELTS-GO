'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { BILLING_PERIODS, PLAN_KEYS, monthlyPrice, type PlanKey } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { LinkButton } from '@/components/ui/button';
import { SectionHeading } from './section-heading';
import { InView } from './in-view';

const POPULAR: PlanKey = 'PRO';

export function Pricing() {
  const { t, locale } = useI18n();
  const p = t.landing.pricing;
  const [months, setMonths] = useState<number>(1);
  const nf = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'ru-RU');

  return (
    <section id="pricing" className="scroll-mt-24 px-5 py-20 sm:py-28">
      <InView>
        <SectionHeading eyebrow={t.landing.nav.pricing} title={p.title} subtitle={p.subtitle} />
      </InView>

      <div className="mt-10 flex justify-center">
        <div role="radiogroup" aria-label={p.title} className="glass inline-flex rounded-2xl p-1.5">
          {BILLING_PERIODS.map((b) => (
            <button
              key={b.months}
              role="radio"
              aria-checked={months === b.months}
              onClick={() => setMonths(b.months)}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-sm font-semibold transition-all sm:flex-row sm:px-4',
                months === b.months ? 'bg-surface-solid text-ink shadow-[var(--shadow-card)]' : 'text-ink-soft hover:text-ink',
              )}
            >
              {p.periods[String(b.months) as '1' | '3' | '12']}
              {b.discount > 0 && <span className="whitespace-nowrap rounded-md bg-success/15 sm:ml-1.5 px-1.5 py-0.5 text-[11px] text-success">{fmt(p.save, { n: b.discount * 100 })}</span>}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-4 text-center text-sm font-medium text-ink-soft">{p.trial}</p>

      <div className="mx-auto mt-10 grid max-w-6xl gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLAN_KEYS.map((key, i) => {
          const plan = p.plans[key];
          const popular = key === POPULAR;
          const price = monthlyPrice(key, months);
          return (
            <InView key={key} delay={i * 0.06}>
              <article
                className={cn(
                  'relative flex h-full flex-col rounded-[1.5rem] p-6',
                  popular ? 'bg-brand-gradient text-white shadow-[0_30px_80px_-30px_var(--brand)]' : 'glass',
                )}
              >
                {popular && <span className="absolute -top-3 left-6 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-ink shadow">{p.popular}</span>}
                <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                <p className={cn('mt-1 text-sm', popular ? 'text-white/80' : 'text-ink-faint')}>{plan.desc}</p>
                <p className="mt-6 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-extrabold tabular-nums tracking-tight">{price === 0 ? '0' : nf.format(price)}</span>
                  <span className={cn('text-sm', popular ? 'text-white/80' : 'text-ink-faint')}>
                    {p.currency} {p.perMonth}
                  </span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className={cn('mt-0.5 size-4 shrink-0', popular ? 'text-white' : 'text-brand')} />
                      {f}
                    </li>
                  ))}
                </ul>
                <LinkButton
                  href={`/register?plan=${key}&months=${months}`}
                  variant={popular ? 'secondary' : key === 'FREE' ? 'secondary' : 'primary'}
                  className={cn('mt-7 w-full', popular && '!bg-white !text-brand-ink hover:!bg-white/90')}
                >
                  {key === 'FREE' ? p.ctaFree : p.cta}
                </LinkButton>
              </article>
            </InView>
          );
        })}
      </div>
    </section>
  );
}
