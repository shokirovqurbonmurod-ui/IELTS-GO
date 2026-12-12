import type { Metadata } from 'next';
import type { BillingMe } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { BillingPanel, type OrderStatus } from '@/components/billing/billing-panel';

export const metadata: Metadata = { title: 'Subscription' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: orderId } = await searchParams;
  const [{ t }, me] = await Promise.all([getDictionary(), apiFetch<BillingMe>('/billing/me')]);
  let order: OrderStatus | null = null;
  if (orderId && UUID.test(orderId)) {
    order = await apiFetch<OrderStatus>(`/billing/orders/${orderId}`).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    });
  }
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.billing.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.billing.subtitle}</p>
      <BillingPanel me={me} order={order} />
    </div>
  );
}
