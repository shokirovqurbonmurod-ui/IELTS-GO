import { notFound } from 'next/navigation';
import { getDictionary } from '@/i18n';
import { ComingSoon } from '@/components/ui/coming-soon';
import { ALL_NAV_ITEMS, itemText } from '@/components/shell/nav-config';

/**
 * Roadmap sections (Learning, Grammar, IELTS…) that are not built yet.
 * Only paths declared in nav-config with a `phase` resolve; anything else is a 404.
 * Each section gets its own real route folder when its phase is implemented.
 */
export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = ALL_NAV_ITEMS.find((i) => i.href === `/${section}` && i.phase);
  if (!item?.phase) notFound();
  const { t } = await getDictionary();
  return <ComingSoon title={itemText(t, item.label)} phase={item.phase} t={t} />;
}
