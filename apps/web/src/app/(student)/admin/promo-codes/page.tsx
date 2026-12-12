import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PERMISSIONS, type AdminPromo } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requireUser } from '@/lib/session';
import { getDictionary } from '@/i18n';
import { PromoAdmin } from '@/components/billing/promo-admin';

export const metadata: Metadata = { title: 'Promo codes' };

export default async function AdminPromoPage() {
  const user = await requireUser();
  if (!user.permissions.includes(PERMISSIONS.BILLING_MANAGE)) notFound();
  const [{ t }, promos] = await Promise.all([getDictionary(), apiFetch<AdminPromo[]>('/admin/promo-codes')]);
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.billing.admin.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.billing.admin.subtitle}</p>
      <PromoAdmin promos={promos} />
    </div>
  );
}
